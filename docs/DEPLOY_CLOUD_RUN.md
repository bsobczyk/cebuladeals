# Wdrożenie CebulaDeals do Google Cloud Run

Plan wdrożenia trzech serwisów (property-service, scraper-service, frontend)
oraz bazy PostgreSQL+PostGIS do Google Cloud. Obrazy Dockera z repo działają
w Cloud Run **bez zmian w kodzie**.

## Architektura docelowa

| Składnik | Usługa GCP | Uwagi |
|---|---|---|
| PostgreSQL + PostGIS | **Cloud SQL for PostgreSQL** | prywatne IP w VPC, bez publicznego adresu |
| property-service | Cloud Run (service) | `ingress=internal` — niedostępny z internetu |
| scraper-service | Cloud Run (service) | `ingress=internal`, `min-instances=1` + `no-cpu-throttling`, żeby APScheduler działał w tle |
| frontend | Cloud Run (service) | publiczny; przez VPC woła wewnętrzne backendy |
| Migracje Alembic | Cloud Run **Job** | obraz property-service z komendą `alembic upgrade head` |
| Wyjście do internetu (portale, Nominatim, CDN zdjęć) | **Cloud NAT** | wymagany, bo serwisy mają egress przez VPC |

Komunikacja: frontend/scraper → backendy po URL-ach `*.run.app` z egressem
`all-traffic` przez VPC, dzięki czemu `ingress=internal` przepuszcza ruch,
a nic poza frontendem nie jest wystawione publicznie. Baza tylko po
prywatnym IP.

## 0. Wymagania wstępne

```bash
# Zainstalowany gcloud CLI + zalogowanie
gcloud auth login

# Zmienne używane w dalszych komendach
export PROJECT_ID="cebuladeals-prod"        # wybierz własne ID
export REGION="europe-central2"             # Warszawa
export REPO="cebuladeals"
export DB_PASSWORD="$(openssl rand -base64 24)"   # zapisz je w menedżerze haseł!

gcloud projects create $PROJECT_ID          # lub użyj istniejącego
gcloud config set project $PROJECT_ID
gcloud config set run/region $REGION
# Podepnij billing do projektu (konsola lub gcloud billing projects link)

# Włączenie wymaganych API
gcloud services enable \
  run.googleapis.com \
  sqladmin.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com \
  servicenetworking.googleapis.com \
  compute.googleapis.com
```

## 1. Artifact Registry i budowa obrazów

```bash
gcloud artifacts repositories create $REPO \
  --repository-format=docker --location=$REGION

export IMG_BASE="$REGION-docker.pkg.dev/$PROJECT_ID/$REPO"

# Budowa w Cloud Build (z katalogu głównego repo)
gcloud builds submit services/property-service --tag $IMG_BASE/property-service:v1
gcloud builds submit services/scraper-service  --tag $IMG_BASE/scraper-service:v1
gcloud builds submit frontend                  --tag $IMG_BASE/frontend:v1
```

## 2. Sieć: peering dla Cloud SQL + Cloud NAT

```bash
# Zakres adresów dla usług zarządzanych (Cloud SQL private IP)
gcloud compute addresses create google-managed-services-default \
  --global --purpose=VPC_PEERING --prefix-length=16 --network=default

gcloud services vpc-peerings connect \
  --service=servicenetworking.googleapis.com \
  --ranges=google-managed-services-default --network=default

# Cloud NAT — wyjście do internetu dla serwisów z egressem przez VPC
gcloud compute routers create cebula-router --network=default --region=$REGION
gcloud compute routers nats create cebula-nat \
  --router=cebula-router --region=$REGION \
  --auto-allocate-nat-external-ips --nat-all-subnet-ip-ranges
```

## 3. Cloud SQL (PostgreSQL + PostGIS)

```bash
gcloud sql instances create cebuladeals-db \
  --database-version=POSTGRES_17 \
  --tier=db-g1-small \
  --region=$REGION \
  --network=projects/$PROJECT_ID/global/networks/default \
  --no-assign-ip

gcloud sql databases create cebuladeals --instance=cebuladeals-db
gcloud sql users create cebula --instance=cebuladeals-db --password="$DB_PASSWORD"

export DB_IP=$(gcloud sql instances describe cebuladeals-db \
  --format='value(ipAddresses[0].ipAddress)')
```

Rozszerzenie PostGIS instaluje migracja 0001 (`CREATE EXTENSION IF NOT EXISTS
postgis`) — użytkownicy z gcloud mają rolę `cloudsqlsuperuser`, która na to
pozwala.

## 4. Sekret z DATABASE_URL

```bash
echo -n "postgresql+asyncpg://cebula:${DB_PASSWORD}@${DB_IP}:5432/cebuladeals" | \
  gcloud secrets create database-url --data-file=-
```

## 5. Migracje jako Cloud Run Job

Obraz produkcyjny property-service nie uruchamia Alembica sam (w dev robi to
komenda compose), więc migracje wykonujemy osobnym Jobem — przy pierwszym
wdrożeniu i po każdej nowej migracji.

```bash
gcloud run jobs create migrate-db \
  --image=$IMG_BASE/property-service:v1 \
  --region=$REGION \
  --set-secrets=DATABASE_URL=database-url:latest \
  --network=default --subnet=default --vpc-egress=private-ranges-only \
  --command=alembic --args=upgrade,head

gcloud run jobs execute migrate-db --region=$REGION --wait
```

## 6. property-service (wewnętrzny)

```bash
gcloud run deploy property-service \
  --image=$IMG_BASE/property-service:v1 \
  --region=$REGION --port=8000 \
  --ingress=internal --allow-unauthenticated \
  --network=default --subnet=default --vpc-egress=private-ranges-only \
  --set-secrets=DATABASE_URL=database-url:latest \
  --memory=512Mi --min-instances=0 --max-instances=3

export PROPERTY_URL=$(gcloud run services describe property-service \
  --region=$REGION --format='value(status.url)')
```

## 7. scraper-service (wewnętrzny, stale aktywny)

`min-instances=1` + `--no-cpu-throttling` utrzymują instancję przy życiu,
żeby wbudowany harmonogram (APScheduler) odpalał scraping co godzinę, a
przebieg startowy wykonał się po deployu. Egress `all-traffic` + Cloud NAT
dają dostęp do portali i Nominatim.

Uwaga na `SCRAPER_TARGETS` — zawiera przecinki, więc trzeba zmienić
separator `--set-env-vars` (składnia `^|^`):

```bash
gcloud run deploy scraper-service \
  --image=$IMG_BASE/scraper-service:v1 \
  --region=$REGION --port=8000 \
  --ingress=internal --allow-unauthenticated \
  --network=default --subnet=default --vpc-egress=all-traffic \
  --memory=512Mi --min-instances=1 --max-instances=1 --no-cpu-throttling \
  --set-env-vars "^|^PROPERTY_API_URL=${PROPERTY_URL}|SCRAPER_INTERVAL=3600000|SCRAPER_TARGETS=olx mieszkania sprzedaz dabrowa-gornicza,otodom sprzedaz dabrowa-gornicza,gratka mieszkania dabrowa-gornicza,morizon mieszkania dabrowa-gornicza,nieruchomosci-online mieszkanie sprzedaz dabrowa-gornicza,olx mieszkania sprzedaz sosnowiec,otodom sprzedaz sosnowiec,gratka mieszkania sosnowiec,morizon mieszkania sosnowiec,nieruchomosci-online mieszkanie sprzedaz sosnowiec,olx mieszkania sprzedaz zawiercie,otodom sprzedaz zawiercie,gratka mieszkania zawiercie,morizon mieszkania zawiercie,nieruchomosci-online mieszkanie sprzedaz zawiercie"

export SCRAPER_URL=$(gcloud run services describe scraper-service \
  --region=$REGION --format='value(status.url)')
```

## 8. frontend (publiczny)

`ENV` celowo **nie** jest ustawione na `DEV` — bazę wypełnia scraper, nie
seeder mocków.

```bash
gcloud run deploy frontend \
  --image=$IMG_BASE/frontend:v1 \
  --region=$REGION --port=3000 \
  --allow-unauthenticated \
  --network=default --subnet=default --vpc-egress=all-traffic \
  --memory=512Mi --min-instances=0 --max-instances=5 \
  --set-env-vars "PROPERTY_API_URL=${PROPERTY_URL},SCRAPER_API_URL=${SCRAPER_URL}"

gcloud run services describe frontend --region=$REGION --format='value(status.url)'
```

## 9. Weryfikacja wdrożenia

```bash
# Frontend odpowiada i renderuje oferty
curl -s "$(gcloud run services describe frontend --region=$REGION --format='value(status.url)')" | grep -o "ofert w bazie"

# Logi scrapera — przebieg startowy i harmonogram
gcloud run services logs read scraper-service --region=$REGION --limit=30

# Status scrapera przez proxy frontendu
curl -s "$(gcloud run services describe frontend --region=$REGION --format='value(status.url)')/api/scrape"

# Migracje
gcloud run jobs executions list --job=migrate-db --region=$REGION
```

## 10. Kolejne wdrożenia (nowa wersja)

```bash
export TAG=v2
gcloud builds submit services/property-service --tag $IMG_BASE/property-service:$TAG
gcloud run jobs update migrate-db --image=$IMG_BASE/property-service:$TAG --region=$REGION
gcloud run jobs execute migrate-db --region=$REGION --wait
gcloud run deploy property-service --image=$IMG_BASE/property-service:$TAG --region=$REGION
# analogicznie scraper-service i frontend
```

## Opcja: Cloud Scheduler zamiast wbudowanego harmonogramu

Pozwala zejść ze scraperem do `min-instances=0` (niższy koszt), kosztem
zmiany modelu wyzwalania:

- scraper deployowany z `--ingress=all --no-allow-unauthenticated`,
- Cloud Scheduler co godzinę robi `POST /scrape/run` z tokenem OIDC:

```bash
gcloud services enable cloudscheduler.googleapis.com
gcloud iam service-accounts create scraper-invoker
gcloud run services add-iam-policy-binding scraper-service --region=$REGION \
  --member="serviceAccount:scraper-invoker@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role=roles/run.invoker
gcloud scheduler jobs create http scrape-hourly --location=$REGION \
  --schedule="0 * * * *" --http-method=POST \
  --uri="${SCRAPER_URL}/scrape/run" \
  --oidc-service-account-email="scraper-invoker@${PROJECT_ID}.iam.gserviceaccount.com"
```

Uwaga: `POST /scrape/run` zwraca 202 i pracuje w tle — przy `min-instances=0`
Cloud Run może zdusić CPU po odpowiedzi, więc ta opcja wymaga też
`--no-cpu-throttling` albo przerobienia endpointu na synchroniczny.
Dlatego na start rekomendowany jest wariant z sekcji 7.

## Koszty (rząd wielkości, region Warszawa)

- Cloud SQL `db-g1-small`: ~25–35 USD/mies. (największa pozycja; na testy można `db-f1-micro`),
- scraper `min-instances=1` + CPU always-on (512 MB): ~15–20 USD/mies.,
- frontend i property-service skalują do zera — grosze przy małym ruchu,
- Cloud NAT: ~1–2 USD + transfer.

## Na przyszłość (poza zakresem pierwszego wdrożenia)

- **CI/CD**: `cloudbuild.yaml` + trigger na push do `main` (build 3 obrazów →
  job migracji → deploy).
- **Własna domena**: `gcloud run domain-mappings create` lub Load Balancer + CDN.
- **Meilisearch (Etap 3)**: brak odpowiednika serverless — Compute Engine
  e2-small z dyskiem albo Memorystore-podobna usługa zewnętrzna.
- Backendy za IAM (`--no-allow-unauthenticated` + tokeny ID w kodzie) zamiast
  samego `ingress=internal`, jeśli projekt będzie współdzielony z innymi
  usługami w VPC.
