# Wdrożenie CebulaDeals na VPS (Hostinger, Docker + Traefik)

Aplikacja wjeżdża na VPS niemal 1:1 — całość opisuje
[docker-compose.prod.yml](../docker-compose.prod.yml). Jedynym publicznym
wejściem jest Traefik (HTTPS na Twojej domenie) → frontend; baza, property-service
i scraper zostają w wewnętrznej sieci Dockera.

## 0. Przygotowanie

1. **Domena**: w panelu DNS dodaj rekord `A` wskazujący na IP VPS-a, np.
   `cebuladeals.twojadomena.pl -> 123.45.67.89`. Poczekaj aż DNS się rozpropaguje
   (`nslookup cebuladeals.twojadomena.pl`).
2. **SSH**: `ssh root@IP_VPS` (klucz/hasło z panelu Hostingera).
3. **Rozpoznaj instalację Traefika** (szablon Hostingera potrafi się różnić):

```bash
docker ps                                  # nazwa kontenera Traefika
docker network ls                          # nazwa sieci, w której działa (np. "traefik", "web")
docker inspect <kontener-traefika> --format '{{json .Args}}' | tr ',' '\n' \
  | grep -iE 'certificatesresolvers|entrypoints'
```

Zanotuj: **nazwę sieci**, **nazwę certresolvera** (np. `letsencrypt`,
`mytlschallenge`) i nazwy entrypointów (zwykle `web`/`websecure`; jeśli inne,
popraw labelki w compose). Te wartości trafią do `.env`.

## 1. Kod na serwerze

Repo jest lokalne — najpierw wypchnij je na GitHub (rekomendowane):

```bash
# lokalnie (raz)
gh repo create CebulaDeals --private --source . --push
```

Na VPS:

```bash
apt-get update && apt-get install -y git
git clone https://github.com/TWOJ_LOGIN/CebulaDeals.git /opt/cebuladeals
cd /opt/cebuladeals
```

(Alternatywa bez GitHuba: `rsync -av --exclude .git --exclude node_modules
--exclude .next --exclude .venv ./ root@IP_VPS:/opt/cebuladeals/`.)

## 2. Konfiguracja `.env`

```bash
cd /opt/cebuladeals
cp .env.example .env
nano .env
```

Ustaw:

```dotenv
# WYGENERUJ silne hasło: openssl rand -base64 24
POSTGRES_USER=cebula
POSTGRES_PASSWORD=<silne-haslo>
POSTGRES_DB=cebuladeals

# USUŃ lub zostaw puste — na produkcji nie seedujemy mocków
ENV=

SCRAPER_INTERVAL=3600000
SCRAPER_TARGETS=olx mieszkania sprzedaz dabrowa-gornicza,otodom sprzedaz dabrowa-gornicza,gratka mieszkania dabrowa-gornicza,morizon mieszkania dabrowa-gornicza,nieruchomosci-online mieszkanie sprzedaz dabrowa-gornicza,olx mieszkania sprzedaz sosnowiec,otodom sprzedaz sosnowiec,gratka mieszkania sosnowiec,morizon mieszkania sosnowiec,nieruchomosci-online mieszkanie sprzedaz sosnowiec,olx mieszkania sprzedaz zawiercie,otodom sprzedaz zawiercie,gratka mieszkania zawiercie,morizon mieszkania zawiercie,nieruchomosci-online mieszkanie sprzedaz zawiercie

# --- Wdrożenie / Traefik (wartości z kroku 0.3) ---
DOMAIN=cebuladeals.twojadomena.pl
TRAEFIK_NETWORK=traefik
CERT_RESOLVER=letsencrypt
```

`DATABASE_URL` z dev-owego `.env` nie jest używany — compose produkcyjny
składa go sam z hostem `db`.

## 3. Start

```bash
cd /opt/cebuladeals
docker compose -f docker-compose.prod.yml up -d --build
```

Pierwszy build trwa kilka minut (obrazy Pythona + build Next.js).

> **VPS z 4 GB RAM**: build Next.js bywa pamięciożerny. Jeśli build padnie,
> dodaj swap: `fallocate -l 2G /swapfile && chmod 600 /swapfile &&
> mkswap /swapfile && swapon /swapfile` (i wpis w `/etc/fstab`).

## 4. Weryfikacja

```bash
docker compose -f docker-compose.prod.yml ps          # 4 kontenery, db/api/scraper "healthy"
docker compose -f docker-compose.prod.yml logs property-service | grep -i alembic
docker compose -f docker-compose.prod.yml logs scraper-service | grep -E "app.runner|app.scrapers"
# oczekiwane: "Start scrapowania (startup)" i liczby per portal/miasto

curl -I https://cebuladeals.twojadomena.pl            # 200 + certyfikat Let's Encrypt
```

W przeglądarce: dashboard z ofertami (scraper wypełnia pustą bazę w ~2–3 min
od startu), przycisk „Odśwież ogłoszenia" działa przez wewnętrzny proxy.

## 5. Aktualizacje aplikacji

```bash
cd /opt/cebuladeals
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Migracje wykonują się automatycznie przy starcie property-service.

## 6. Backup bazy

```bash
# ręcznie
docker exec cebuladeals-db pg_dump -U cebula cebuladeals | gzip > /root/backup-$(date +%F).sql.gz

# codziennie o 3:00 (crontab -e)
0 3 * * * docker exec cebuladeals-db pg_dump -U cebula cebuladeals | gzip > /root/backups/cebuladeals-$(date +\%F).sql.gz
```

Przywracanie: `gunzip -c backup.sql.gz | docker exec -i cebuladeals-db psql -U cebula cebuladeals`.

## 7. Bezpieczeństwo — checklista

- [ ] Zapora: otwarte tylko 22, 80, 443 (`ufw allow 22,80,443/tcp && ufw enable`,
      jeśli szablon Hostingera nie skonfigurował tego sam).
- [ ] Logowanie po kluczu SSH, wyłączone hasło (`/etc/ssh/sshd_config`:
      `PasswordAuthentication no`).
- [ ] `.env` tylko na serwerze (jest w `.gitignore`), silne hasło bazy.
- [ ] Baza i API bez publikowanych portów — sprawdź: `docker ps` nie powinno
      pokazywać `0.0.0.0:5432` ani `:8000`.
- [ ] Automatyczne aktualizacje systemu: `apt-get install unattended-upgrades`.

## Rozwiązywanie problemów

| Objaw | Przyczyna / naprawa |
|---|---|
| Traefik zwraca 404 | zła nazwa sieci w `TRAEFIK_NETWORK` albo router nie widzi labelek — sprawdź `docker network inspect <sieć>` czy frontend jest podpięty |
| Brak certyfikatu / błąd TLS | `CERT_RESOLVER` niezgodny z konfiguracją Traefika; sprawdź logi: `docker logs <traefik>` |
| Frontend 502 | frontend nie wstał (`docker compose logs frontend`) lub zły port w labelce (musi być 3000) |
| Scraper: same błędy 403 | portal blokuje IP serwerowni — rozważ nagłówki/odstępy, docelowo proxy |
| Wolny build na VPS | buduj obrazy lokalnie i wypychaj do rejestru (Docker Hub/GHCR), na VPS tylko `pull` |
