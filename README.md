# SOBER RUNNER — Prototype 001

Pierwszy prototyp gry endless runner z grafikami dostarczonymi przez użytkownika.

## Uruchomienie lokalne
1. Rozpakuj archiwum.
2. Otwórz folder `SOBER-RUNNER` w VS Code.
3. Uruchom `index.html` przez rozszerzenie Live Server (zalecane).
   Możesz też uruchomić prosty serwer w folderze projektu:
   `python -m http.server 8000`
4. Otwórz `http://localhost:8000`.

## Sterowanie
- `SPACE` lub `↑` — skok / kickflip
- `↓` — kucanie na ziemi / szybki spadek podczas skoku
- `R` — restart
- Kliknięcie obszaru gry — skok
- Telefon/tablet: tapnięcie lub swipe w górę — skok; swipe w dół — szybki spadek
- Dotykowe przyciski `↑` i `↓` pod grą — skok i kucanie/szybki spadek

## Grafiki
Pliki WebP są zachowane w oryginalnej rozdzielczości 2x. Gra wyświetla je w skali 0.5.

## Co zawiera prototyp
- Animacja jazdy z dwóch klatek.
- Sekwencja skoku z siedmiu klatek.
- Kucanie.
- Sześć wariantów przeszkód.
- Latająca przeszkoda z torby.
- Przewijane podłoże i chmury.
- Kolizje, rosnąca prędkość, wynik i lokalny rekord w przeglądarce.

## Ważne ograniczenia prototypu
- Rekord jest zapisywany lokalnie w `localStorage` na danym urządzeniu/przeglądarce.
- Nie ma jeszcze globalnego rankingu ani Supabase.
- Parametry fizyki, hitboxy i częstotliwość przeszkód będą wymagały wspólnego testowania i dostrojenia.
- Font z Google Fonts wymaga internetu; sama mechanika i grafiki gry nie wymagają zewnętrznych usług.


## Aktualizacja sterowania — Prototype 002
- Wciśnięcie `↓` w powietrzu uruchamia szybki spadek.
- Dodano obsługę gestów dotykowych: tap/swipe up = skok, swipe down = szybki spadek.
- Dodano ekranowe przyciski góra/dół na urządzeniach dotykowych.


## Prototype 003 — Game Over / nickname UI
- Game Over shows a nickname input, Submit Score, and Restart buttons.
- Nickname is required and limited to 16 characters.
- Submit currently displays a placeholder confirmation only; no database or online score is saved yet.
- UI uses Roboto Mono.
