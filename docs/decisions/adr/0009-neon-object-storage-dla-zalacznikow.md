---
id: adr-0009-neon-object-storage
status: Accepted
last_reviewed: 2026-12-01
type: decision
scope: backend/infrastructure/storage
---

# Neon Object Storage jako jedyny magazyn załączników

## Kontekst
Pliki załączników (Karty BO) i zgłoszeń błędów były zapisywane na lokalnym dysku serwera. Dysk
nie przeżywa wdrożenia ani zmiany instancji, a istniejące pliki lokalne nie mają wartości.
Neon udostępnia Object Storage zgodny z S3 (path-style, podpisy SigV4, bucket per branch Neon).

## Decyzja
- Jedynym magazynem jest Neon Object Storage; lokalny dysk przestaje być wspierany. Kod ma jedną
  ścieżkę, a testy używają magazynu w pamięci zdefiniowanego w kodzie testów.
- Klient: `boto3` (piny `==` w `requirements.txt`). Adapter `NeonAttachmentStorage` leży w
  `infrastructure/storage/`; kontrakt `AttachmentStorage` ma `save`, `open` (strumień), `read`,
  `delete`, `restore`. Błędy S3 mapuje na wyjątki domenowe: brak obiektu → 404, awaria lub
  przeciążenie → 503, odrzucone poświadczenia → 502.
- Pliki są serwowane przez backend (streaming), bez presigned URL. Dzięki temu `GET
  /attachments/{id}/content` i archiwum ZIP zachowują autoryzację `CAN_VIEW_ATTACHMENTS`, a
  frontend się nie zmienia. Bucket nie jest publiczny.
- Konfiguracja z env: `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`,
  `AWS_SECRET_ACCESS_KEY` (wymagane, aplikacja nie startuje bez nich) oraz opcjonalny
  `AWS_S3_BUCKET` (domyślnie `a-paulo-attachments`). Brakujący bucket jest tworzony przy pierwszym
  zapisie. Środowiska rozróżnia wyłącznie env (osobny branch Neon).
- Klucz obiektu ma postać `<kontekst>/<uuid4hex><rozszerzenie>` i jest walidowany w każdej
  operacji; kolumna `storage_backend` nowych rekordów to `neon` i nie steruje odczytem.
- Rekordy z wcześniejszym magazynem lokalnym nie są migrowane; ich pliki są nieosiągalne (404).

## Alternatywy
- **Presigned URL**: omija autoryzację backendu i CORS bucketu, zmienia kontrakt frontendu.
- **Pozostawienie lokalnego dysku**: nie przeżywa wdrożenia, dwie ścieżki kodu.
- **`moto` w testach**: dodatkowa zależność; wystarczy `Stubber` botocore i fake w pamięci.

## Konsekwencje
- Neon Object Storage jest w wersji beta; to zaakceptowane ryzyko.
- Brak obsługi `Range`, `ETag` i `Last-Modified` w odpowiedzi `/content` (strumień z backendu).
  Wyjątek: zdjęcia wolontariuszy (`GET /volunteers/{id}/photo`) mają `Cache-Control: private, no-cache`,
  `Vary: Authorization` i `ETag` z `photo_updated_at`; niezmienione zdjęcie daje `304` po autoryzacji
  i bez otwierania obiektu. Plik nadal trafia do klienta wyłącznie przez backend.
- Pobranie ZIP trzyma wątek i sesję DB do końca odpowiedzi; budowa archiwum ma budżet czasu
  (po przekroczeniu `503`), timeouty połączeń i ograniczoną pulę połączeń klienta.
- Usunięcie załącznika odczytuje obiekt (kopia na wypadek błędu commitu) i przywraca go przy
  niepowodzeniu zapisu w bazie.
