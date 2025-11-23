# Laboratorium 7 - Komunikacja sieciowa

Projekt React Native z frameworkiem Expo implementujący komunikację sieciową (HTTP i WebSocket) dla aplikacji walki z przeciwnikiem.

## Funkcjonalności

1. **Pobieranie danych przeciwnika z serwera HTTP**: Po załadowaniu ekranu walki, dane przeciwnika (rasa, siła, wytrzymałość) są pobierane z serwera HTTP.
2. **Komunikacja WebSocket podczas walki**: Podczas walki aplikacja łączy się z serwerem WebSocket, który może wysyłać losowe zdarzenia (np. cudowny wzrost siły lub wytrzymałości przeciwnika).

## Instalacja

1. Zainstaluj zależności:
```bash
npm install
```

2. Zainstaluj zależności serwera (jeśli jeszcze nie są zainstalowane):
```bash
npm install express ws
```

## Uruchomienie

### 1. Uruchom serwer

W jednym terminalu uruchom serwer HTTP i WebSocket:
```bash
npm run server
```

Serwer będzie dostępny na:
- HTTP: `http://localhost:3000`
- WebSocket: `ws://localhost:3001`

### 2. Uruchom aplikację React Native

W drugim terminalu uruchom aplikację Expo:
```bash
npm start
```

Następnie wybierz platformę (Android, iOS lub Web).

## Uwagi

- **WAŻNE**: Upewnij się, że serwer jest uruchomiony przed uruchomieniem aplikacji mobilnej.
- Aplikacja automatycznie używa odpowiedniego adresu:
  - **Android Emulator**: `10.0.2.2:3000` (automatycznie)
  - **iOS Simulator**: `localhost:3000` (automatycznie)
  - **Web**: `localhost:3000` (automatycznie)
  - **Fizyczne urządzenie**: Jeśli używasz fizycznego urządzenia, musisz zmienić adres w `App.js` na IP twojego komputera w sieci lokalnej (np. `192.168.1.100:3000`)

## Rozwiązywanie problemów

### Błąd "Network request failed"
- Sprawdź, czy serwer jest uruchomiony (`npm run server`)
- Sprawdź, czy port 3000 nie jest zajęty przez inną aplikację
- Dla fizycznych urządzeń: upewnij się, że urządzenie i komputer są w tej samej sieci Wi-Fi

### Błąd WebSocket
- Upewnij się, że serwer WebSocket jest uruchomiony (jest częścią `server.js`)
- Sprawdź połączenie sieciowe

## Struktura projektu

- `App.js` - Główny komponent aplikacji z logiką walki i komunikacją sieciową
- `server.js` - Serwer HTTP i WebSocket
- `package.json` - Zależności projektu
- `assets/` - Obrazy i zasoby aplikacji

