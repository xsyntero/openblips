<div align="center">

<img src="images/hero.svg" width="640" alt="Pięć małych robotów podaje sobie kartkę papieru">

# OpenBlips

**Zespół agentów AI, który buduje z Tobą strony i gry na Twoim komputerze.**

Piszesz jedno zdanie. Agenci dopytują, planują, budują, dopracowują i testują, a Ty widzisz, jak przekazują sobie pracę.

<a href="https://github.com/xsyntero/openblips/releases/latest"><img src="images/download.pl.svg" height="52" alt="Pobierz na Windowsa"></a>

[![Najnowsze wydanie](https://img.shields.io/github/v/release/xsyntero/openblips?label=wydanie&color=f2a93b)](https://github.com/xsyntero/openblips/releases/latest)
![Windows 10 i 11](https://img.shields.io/badge/Windows-10%20%7C%2011-4a90e2)
[![Licencja: PolyForm Noncommercial](https://img.shields.io/badge/licencja-PolyForm%20Noncommercial-2fb67c)](LICENSE.md)

[Jak to działa](#jak-to-działa) · [Zespół](#poznaj-zespół) · [Instalacja](#instalacja) · [Prywatność](#co-mogą-agenci-i-co-wychodzi-z-komputera) · [Pytania](#pytania) · [English](README.md)

</div>

![Nagranie z OpenBlips: z jednego zdania powstaje gra o kocie, który łowi ryby, a agenci podają sobie pracę](images/demo.webp)

<p align="center"><sub>Prawdziwy przebieg w przyspieszeniu: 8 minut pracy w 40 sekund.</sub></p>

OpenBlips jest dla osób, które mają pomysł, a nie piszą kodu. Nie ma tu terminala ani technicznych pytań i niczego nie trzeba najpierw ustawiać. Aplikacja korzysta z Twojej subskrypcji Claude przez oficjalny program [Claude Code](https://claude.com/claude-code) na Twoim komputerze.

Aplikacja jest po polsku i po angielsku. Polski włącza się sam, gdy Windows jest po polsku, a język zmienisz w ustawieniach. Zrzuty ekranu poniżej pokazują wersję angielską.

## Dlaczego zespół, a nie jeden czat

- **Widzisz, kto co robi.** Każdy agent ma twarz, zajęcie i status. Gdy kończy, przekazuje następnemu zadanie na piśmie, a Ty możesz je przeczytać.
- **Ktoś sprawdza wynik.** Tester otwiera projekt w prawdziwej przeglądarce, klika, pisze i gra, w rozmiarze komputera i telefonu. Usterki wracają do poprawy, zanim dostaniesz wynik.
- **Każdy agent ma dobrany model.** Mocniejsze modele Claude budują, lżejszy testuje. Możesz to zmienić u każdego agenta.
- **Dostajesz zwykłe pliki.** HTML, CSS i JavaScript w folderze na dysku. Otworzysz je bez OpenBlips i bez internetu.

## Jak to działa

![Piszesz do Planisty, który przekazuje zadanie Budowniczemu albo Programiście, potem pracuje Grafik, a na końcu Tester. Tester odsyła usterki albo zatwierdza wynik.](images/flow.pl.svg)

1. **Napisz, co chcesz zrobić.** Wystarczy „strona o moich roślinach”. Możesz dodać własne zdjęcia, do 8 naraz.
2. **Odpowiedz na kilka pytań.** Planista pyta o nastrój, odbiorców i to, co najważniejsze. Gotowe odpowiedzi wystarczy kliknąć, a wybór możesz też zostawić jemu.
3. **Zatwierdź zespół.** Planista proponuje, kto zajmie się projektem. Zacznij od razu albo zmień skład.
4. **Patrz, jak praca krąży.** Pasek nad rozmową pokazuje, kto teraz pracuje i kto będzie następny. Każde przekazanie widać w rozmowie: jest zadanie i lista warunków, które trzeba spełnić.
5. **Odbierz sprawdzony wynik.** Tester przechodzi przez tę listę. Jeśli po dwóch rundach poprawek coś nadal nie działa, Planista mówi o tym wprost.

![Programista przekazał grę o kocie Grafikowi, a panel zespołu pokazuje, kto pracuje](images/team.png)

Razem z wynikiem dostajesz listę tego, co zespół sprawdził i czego sprawdzić nie mógł:

![Gotowa gra o kocie: lista sprawdzonych rzeczy, uwagi i pomysły na dalsze zmiany](images/result.webp)

## Poznaj zespół

| | Agent | Co robi | Model |
|:-:|---|---|---|
| <img src="images/team/planner.svg" width="56" alt=""> | **Planista** | Rozmawia z Tobą, układa plan i rozdaje zadania. Tylko on zadaje Ci pytania. | Claude Opus |
| <img src="images/team/builder.svg" width="56" alt=""> | **Budowniczy** | Tworzy strony i wszystko, co nie jest grą. | Claude Opus |
| <img src="images/team/coder.svg" width="56" alt=""> | **Programista** | Pisze gry: zasady, sterowanie i poziomy. | Claude Opus |
| <img src="images/team/artist.svg" width="56" alt=""> | **Grafik** | Ogląda projekt na ekranie i poprawia kolory, rysunki i animacje. | Claude Opus |
| <img src="images/team/tester.svg" width="56" alt=""> | **Tester** | Używa projektu jak zwykła osoba i odsyła usterki. | Claude Sonnet |

Skład zależy od projektu. Stronę robią Planista, Budowniczy i Tester, a Grafika możesz dołączyć. Grę robią Planista, Programista, Grafik i Tester. Inne rzeczy działające w przeglądarce, na przykład kalkulator albo quiz, dostaje zespół ogólny, więc wynik może być słabszy.

### Ustaw zespół po swojemu

Zalecany zespół działa bez żadnych ustawień. Jeśli chcesz coś zmienić, otwórz **Ustawienia**, a w nich **Zespół**:

- **Zmień agenta:** imię, kolor, głowę, model Claude i to, jak długo myśli.
- **Daj mu stałe wskazówki**, na przykład „dodawaj mój podpis na dole każdej strony”. Agent dostaje je w każdym projekcie.
- **Dodaj do sześciu własnych agentów.** Opisz ich zajęcie zwykłymi słowami. Możesz zacząć od przykładu: Redaktor, Dźwiękowiec albo Tłumacz.
- **Wybierz, jak dokładnie pracuje zespół:** Oszczędnie, Zalecane albo Najdokładniej.

W dziale **Wygląd** wybierzesz jasny albo ciemny motyw, powiększysz tekst i wyłączysz animacje.

![Edycja agenta: imię, kolor, głowa, stałe wskazówki i model](images/agent.png)

## Co możesz zrobić

<table>
<tr>
<td width="50%"><img src="images/website.png" alt="Gotowa strona o roślinach otwarta w OpenBlips"></td>
<td width="50%"><img src="images/game.png" alt="Snail Mail, mała gra zrobiona z jednego zdania"></td>
</tr>
<tr>
<td><b>Strony</b> o hobby, dla klubu, na wydarzenie, z rodzinnymi przepisami</td>
<td><b>Gry</b> w przeglądarce, na klawiaturę albo dotyk</td>
</tr>
</table>

Na razie nie powstaną tu sklepy internetowe, konta użytkowników, aplikacje na telefon ani nic, co potrzebuje serwera lub bazy danych.

## Gdy pierwsza wersja jest gotowa

- **Kliknij to, co chcesz zmienić.** W podglądzie wskaż nagłówek albo obrazek i napisz, jak ma być.
- **Napisz do jednego agenta.** Każdy ma pod projektem osobną rozmowę. Poproś Grafika wprost o inne kolory, a Tester i tak sprawdzi zmianę.
- **Miej projekt obok rozmowy.** Panel po prawej ma podgląd, postęp zespołu i pliki projektu. Zwiniesz go, gdy potrzebujesz miejsca.
- **Wróć do wcześniejszej wersji.** Aplikacja trzyma do 15 ostatnich, a powrót też możesz cofnąć.
- **Zobacz projekt jak na telefonie.** Podgląd ma szerokość komputera i telefonu.
- **Zapytaj, co dalej.** Planista podsuwa kilka następnych kroków.
- **Zajmij się czymś innym.** Windows da znać, gdy zespół skończy albo o coś zapyta.
- **Zabierz projekt ze sobą.** Zapisz go jako ZIP, żeby wysłać komuś albo wrzucić na dowolny hosting.

![Kliknięcie nagłówka strony, żeby go zmienić](images/point.png)

## Instalacja

Potrzebujesz:

- Windowsa 10 lub 11, 64-bitowego
- płatnego planu Claude, który obejmuje Claude Code, na przykład Pro albo Max
- programu [Claude Code](https://claude.com/claude-code). Jeśli go nie masz, OpenBlips otworzy oficjalny instalator.

Potem:

1. Otwórz [najnowsze wydanie](https://github.com/xsyntero/openblips/releases/latest) i pobierz plik `OpenBlips-Setup`.
2. Uruchom go. Windows może pokazać ostrzeżenie, bo instalator nie jest jeszcze podpisany. Wybierz **Więcej informacji**, potem **Uruchom mimo to**.
3. Przy pierwszym uruchomieniu aplikacja przedstawi zespół i sprawdzi połączenie z Claude.
4. Napisz, co chcesz zrobić.

**Aktualizacje** pobierają się same, także wtedy, gdy OpenBlips jest otwarty. Gdy nowa wersja jest gotowa, po lewej pojawia się karta. Nic się nie zainstaluje, dopóki nie wybierzesz **Zaktualizuj**. Okno zostaje na ekranie, a Ty wracasz do tego samego projektu i niewysłanego tekstu. Jeśli zespół pracuje, aktualizacja poczeka.

## Co mogą agenci i co wychodzi z komputera

| | Co się dzieje |
|---|---|
| **Pliki w folderze projektu** | Agenci czytają je i zmieniają swobodnie. |
| **Pliki poza nim** | Agent musi zapytać, a Ty pozwalasz albo nie. |
| **Polecenia i programy** | Agenci nie mają narzędzia, które by je uruchamiało. |
| **Twoje konto Claude** | Logujesz się przez Claude Code. OpenBlips nie widzi Twojego hasła. |
| **Do Anthropic** | Trafiają Twoje wiadomości, zdjęcia i pliki projektu, przez Claude Code, z Twojego konta. |
| **Do GitHuba** | Trafia pytanie o nową wersję aplikacji i jej pobranie. |
| **Do nas** | Nic. OpenBlips nie ma własnych kont, serwera ani statystyk. |

Projekty leżą w `Dokumenty\OpenBlips`. Dodane zdjęcia aplikacja zmniejsza i usuwa z nich ukryte dane, takie jak miejsce zrobienia. Usunięte projekty trafiają do archiwum i możesz je przywrócić.

## Pytania

<details>
<summary><b>Czy to jest za darmo?</b></summary>
<br>
Do użytku niekomercyjnego tak. Płacisz tylko Anthropic za swój plan Claude, tak jak dotąd.
</details>

<details>
<summary><b>Ile to trwa?</b></summary>
<br>
Gra z nagrania powstała w 10 minut. Strona o roślinach zajęła zespołowi około 6 minut pracy. Większe projekty i rundy poprawek trwają dłużej.
</details>

<details>
<summary><b>Ile limitu Claude zużywa projekt?</b></summary>
<br>
To zależy od projektu i planu. Nad projektem pracuje kilku agentów, więc zużycie jest większe niż przy jednym czacie. Ile limitu już poszło, zobaczysz w <b>Ustawieniach</b>, w dziale <b>Claude</b>. Mniej zużywa tryb <b>Oszczędnie</b> i skład bez Grafika.
</details>

<details>
<summary><b>Co, jeśli limit skończy się w trakcie?</b></summary>
<br>
Zespół się zatrzyma, a aplikacja pokaże, kiedy limit się odnowi. Praca jest zapisana. Potem klikasz <b>Wznów</b> i zespół kończy. Tak samo jest po zamknięciu aplikacji.
</details>

<details>
<summary><b>Co, jeśli Claude jest przeciążony?</b></summary>
<br>
Agent dokończy pracę na lżejszym modelu Claude. Możesz to wyłączyć w <b>Ustawieniach</b>, w dziale <b>Claude</b>.
</details>

<details>
<summary><b>Jak wrzucić stronę do internetu?</b></summary>
<br>
OpenBlips nie publikuje stron. Zapisz projekt jako ZIP i wgraj pliki na dowolny hosting, który przyjmuje zwykłe strony HTML.
</details>

<details>
<summary><b>Czy działa na Macu, Linuksie albo z innym modelem niż Claude?</b></summary>
<br>
Na razie nie. Ta wersja działa tylko na Windowsie i tylko z Claude.
</details>

## Kod i zgłoszenia

Jak uruchomić aplikację z kodu, opisuje [angielskie README](README.md#run-it-from-source).

To wczesna wersja i coś może się zepsuć. [Napisz zgłoszenie](https://github.com/xsyntero/openblips/issues): o co prosiłeś lub prosiłaś zespół, co się stało i jaką masz wersję. Zgłoszenia są publiczne, więc pomiń prywatne dane.

## Licencja

Kod jest jawny na licencji [PolyForm Noncommercial 1.0.0](LICENSE.md). Prywatnie, do nauki, w szkole i w organizacji charytatywnej używasz OpenBlips za darmo. To nie jest licencja open source, bo nie pozwala na użytek komercyjny. Do użytku w firmie potrzebujesz osobnej licencji: [napisz zgłoszenie](https://github.com/xsyntero/openblips/issues).

Czcionki, ikony i biblioteki innych autorów mają własne licencje, wypisane w [NOTICE.md](NOTICE.md).

OpenBlips to niezależny projekt. Anthropic go nie tworzy, nie poleca i nie wspiera. Claude jest znakiem towarowym Anthropic.
