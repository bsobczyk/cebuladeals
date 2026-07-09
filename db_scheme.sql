-- Rejestracja typu wyliczeniowego dla rynku (opcjonalnie)
CREATE TYPE market_type AS ENUM ('wtórny', 'pierwotny');

-- NOWA TABELA: Słownik portali ogłoszeniowych
CREATE TABLE portals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), -- Unikalny ID portalu
    name VARCHAR(100) NOT NULL UNIQUE,             -- Nazwa portalu (np. Otodom, OLX)
    url TEXT,                                      -- Główny adres URL portalu (np. https://www.otodom.pl)
    has_api BOOLEAN DEFAULT FALSE,                 -- Czy portal oferuje oficjalne API (true/false)
    icon_url TEXT                                  -- Link do ikonki/logo portalu do wyświetlania w CRM
);

-- GŁÓWNA TABELA: Ogłoszenia nieruchomości
CREATE TABLE advertisements (
    -- Pola systemowe i identyfikatory
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), -- Unikalny ID tworzony automatycznie
    title VARCHAR(255) NOT NULL,                    -- Tytuł ogłoszenia
    portal_id UUID NOT NULL REFERENCES portals(id),  -- Powiązanie z nową tabelą portali (NOWE)
    url TEXT NOT NULL UNIQUE,                       -- URL do ogłoszenia (unikalny)
    thumbnail_url TEXT,                             -- Link do miniaturki zdjęcia
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, -- Data dodania do bazy
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, -- Data aktualizacji w bazie

    -- Lokalizacja i podstawowe parametry
    city VARCHAR(100),                              -- Miasto (np. Wrocław)
    district VARCHAR(100),                          -- Dzielnica (np. Krzyki)
    address VARCHAR(255),                           -- Adres (np. ul. Drukarska 45)
    price_per_m2 NUMERIC(12, 2),                    -- Cena za m² (np. 14297.20)
    area_m2 NUMERIC(6, 2) NOT NULL,                 -- Powierzchnia (np. 53.50 lub 69.00)
    rooms_count INT NOT NULL,                       -- Liczba pokoi
    floor INT,                                      -- Piętro (np. 0 dla parteru, 3 dla 3. piętra)
    is_high_ground_floor BOOLEAN DEFAULT FALSE,     -- Czy wysoki parter
    building_type VARCHAR(100),                     -- Rodzaj zabudowy (np. Blok, Kamienica)
    is_two_story BOOLEAN DEFAULT FALSE,             -- Czy dwupoziomowe

    -- Finanse i stan prawny
    rent_currency_amount NUMERIC(10, 2),            -- Czynsz (np. 568.00 lub 800.00)
    market_type market_type,                        -- Rynek (wtórny / pierwotny)
    ownership_form VARCHAR(100),                    -- Forma własności (np. pełna własność, odrębna własność)
    advertiser_type VARCHAR(50),                    -- Typ ogłoszeniodawcy (prywatny / firmowy)
    available_from DATE,                            -- Dostępne od (np. 2027-01-01)

    -- Stan techniczny i udogodnienia
    heating_type VARCHAR(100),                      -- Ogrzewanie (np. miejskie)
    finishing_state VARCHAR(100),                   -- Stan wykończenia (np. do zamieszkania)
    is_furnished BOOLEAN,                           -- Umeblowanie (true/false)
    has_balcony BOOLEAN DEFAULT FALSE,              -- Czy ma balkon
    has_elevator BOOLEAN DEFAULT FALSE,             -- Czy jest winda
    has_basement BOOLEAN DEFAULT FALSE,              -- Czy przynależy piwnica (lub komórka lokatorska)
    
    -- Opis i stan budynku
    renovation_details TEXT,                        -- Szczegóły remontu / instalacji
    building_condition_notes TEXT,                  -- Uwagi o budynku (np. zadbana elewacja)
    neighborhood_notes TEXT,                        -- Informacje o okolicy (np. szkoły w pobliżu)
    full_description TEXT                           -- Pełny oryginalny opis tekstowy
);

-- TABELA CRM: Historia kontaktów i ustaleń
CREATE TABLE crm_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertisement_id UUID NOT NULL REFERENCES advertisements(id) ON DELETE CASCADE, -- Powiązanie z ogłoszeniem
    contact_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, -- Data i godzina kontaktu
    was_called BOOLEAN DEFAULT TRUE,                -- Czy dzwoniono (true = telefon, false = np. e-mail/SMS)
    agent_name VARCHAR(100),                        -- Kto kontaktował się z ramienia Twojej firmy
    contact_summary TEXT NOT NULL,                  -- Co ustalono podczas rozmowy
    next_action_date DATE,                          -- Opcjonalnie: Data kolejnego kontaktu (reminder)
    status VARCHAR(50)                              -- Opcjonalnie: Status (np. "Zainteresowany", "Nie odbiera")
);

-- Automatyczne odświeżanie pola updated_at przy modyfikacji ogłoszenia
CREATE OR REPLACE FUNCTION update_ad_timestamp()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = CURRENT_TIMESTAMP;
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_advertisements_modtime
    BEFORE UPDATE ON advertisements
    FOR EACH ROW
    EXECUTE PROCEDURE update_ad_timestamp();