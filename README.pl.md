<div align="center">

<img src="images/hero.svg" width="640" alt="Pięć małych robotów podaje sobie kartkę papieru">

# OpenBlips

**Zespół agentów AI, który buduje z Tobą strony i gry na Twoim komputerze.**

Piszesz jedno zdanie. Agenci dopytują, planują, budują, dopracowują i testują, a Ty widzisz, jak przekazują sobie pracę.

<a href="https://github.com/OpenBlips/openblips/releases/latest"><img src="images/download.pl.svg" height="52" alt="Pobierz na Windowsa"></a>

[![Najnowsze wydanie](https://img.shields.io/github/v/release/OpenBlips/openblips?label=wydanie&color=98f5e1)](https://github.com/OpenBlips/openblips/releases/latest)
![Windows 10 i 11](https://img.shields.io/badge/Windows-10%20%7C%2011-4a90e2)
[![Licencja: PolyForm Noncommercial](https://img.shields.io/badge/licencja-PolyForm%20Noncommercial-2fb67c)](LICENSE.md)

[Strona](https://openblips.vercel.app) · [Jak to działa](#jak-to-działa) · [Zespół](#poznaj-zespół) · [Instalacja](#instalacja) · [Prywatność](#co-mogą-agenci-i-co-wychodzi-z-komputera) · [Pytania](#pytania) · [English](README.md)

</div>

OpenBlips jest dla osób, które mają pomysł, a nie piszą kodu. Nie ma tu terminala ani technicznych pytań i niczego nie trzeba najpierw ustawiać. Aplikacja korzysta z Twojej subskrypcji Claude przez oficjalny program [Claude Code](https://claude.com/claude-code) na Twoim komputerze.

Aplikacja jest po polsku i po angielsku. Polski włącza się sam, gdy Windows jest po polsku, a język zmienisz w ustawieniach. Zrzuty ekranu poniżej pokazują wersję angielską.

## Dlaczego zespół, a nie jeden czat

- **Widzisz, kto co robi.** Każdy agent ma twarz, zajęcie i status. Gdy kończy, przekazuje następnemu zadanie na piśmie, a Ty możesz je przeczytać.
- **Ktoś sprawdza wynik.** Tester otwiera projekt w prawdziwej przeglądarce, klika, pisze i gra, w rozmiarze komputera i telefonu. Usterki wracają do poprawy, zanim dostaniesz wynik.
- **Każdy agent ma dobrany model.** Mocniejsze modele Claude budują, lżejszy testuje. Możesz to zmienić u każdego agenta, z dokładną wersją.
- **Dostajesz zwykłe pliki.** Strony, pliki tekstowe albo skrypty w folderze na dysku. Otworzysz je bez OpenBlips i bez internetu.

## Jak to działa

![Piszesz do Planisty, który przekazuje zadanie Budowniczemu albo Programiście, potem pracuje Grafik, a na końcu Tester. Tester odsyła usterki albo zatwierdza wynik.](images/flow.pl.svg)

1. **Napisz, co chcesz zrobić.** Wystarczy „strona o moich roślinach”. Możesz dodać do 8 własnych zdjęć naraz oraz pliki tekstowe, CSV i PDF. Możesz też dyktować: kliknij mikrofon i mów po polsku albo po angielsku.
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
| <img src="images/team/researcher.svg" width="56" alt=""> | **Badacz** | Szuka w internecie faktów, zanim zacznie się budowa. | Claude Sonnet |
| <img src="images/team/builder.svg" width="56" alt=""> | **Budowniczy** | Tworzy strony i wszystko, co nie jest grą. | Claude Opus |
| <img src="images/team/coder.svg" width="56" alt=""> | **Programista** | Pisze gry: zasady, sterowanie i poziomy. | Claude Opus |
| <img src="images/team/analyst.svg" width="56" alt=""> | **Analityk** | Liczy, porządkuje dane i pokazuje je na wykresach. | Claude Opus |
| <img src="images/team/toolmaker.svg" width="56" alt=""> | **Narzędziowiec** | Robi małe programy i skrypty na Twój komputer. | Claude Opus |
| <img src="images/team/artist.svg" width="56" alt=""> | **Grafik** | Ogląda projekt na ekranie i poprawia kolory, rysunki i animacje. | Claude Opus |
| <img src="images/team/sound-designer.svg" width="56" alt=""> | **Dźwiękowiec** | Dodaje dźwięki i spokojną muzykę tworzone w kodzie. | Claude Opus |
| <img src="images/team/editor.svg" width="56" alt=""> | **Redaktor** | Poprawia teksty, żeby brzmiały naturalnie. | Claude Opus |
| <img src="images/team/translator.svg" width="56" alt=""> | **Tłumacz** | Dodaje inne wersje językowe i przełącznik języka. | Claude Opus |
| <img src="images/team/tester.svg" width="56" alt=""> | **Tester** | Używa projektu jak zwykła osoba i odsyła usterki. | Claude Sonnet |

Skład zależy od projektu. Stronę robią Planista, Budowniczy i Tester, a Grafika możesz dołączyć. Grę robią Planista, Programista, Grafik i Tester. Mały program na Windowsa robią Planista, Narzędziowiec i Tester. Do wszystkiego innego, na przykład planu treningów, Planista sam układa zespół i może dodać agentów tylko do tego projektu. Wynik bywa wtedy słabszy niż przy stronach i grach. Badacz, Analityk, Dźwiękowiec, Redaktor i Tłumacz dołączają, gdy projekt ich potrzebuje.

### Ustaw zespół po swojemu

Zalecany zespół działa bez żadnych ustawień. W **Ustawieniach** możesz więcej:

- **Zmień agenta:** imię, wygląd, model Claude, czas na myślenie i dostęp.
- **Przeczytaj i popraw jego instrukcję i skille.** Widzisz dokładnie, co agent dostaje. Możesz napisać własny skill albo dodać go z folderu lub z linku do GitHuba i w każdej chwili wrócić do naszej wersji.
- **Zobacz, co pamięta.** Gdy napiszesz „zawsze” albo „nigdy”, zespół zapisuje to na następne projekty. Każdą notatkę widać i można ją skasować.
- **Daj stałe wskazówki**, na przykład „dodawaj mój podpis na dole strony”.
- **Dodaj do sześciu własnych agentów.**

Model zmienisz też przy polu wiadomości, dla całego zespołu albo jednego agenta, tylko w tym projekcie.

W dziale **Wygląd** wybierzesz jasny albo ciemny motyw, powiększysz tekst i wyłączysz animacje.

![Ekran Grafika: co umie, imię, kolor i głowa, a w zakładkach instrukcja, skille, pamięć, model i dostęp](images/agent.png)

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

Powstaną tu też **małe programy na Windowsa**, które uruchamiasz dwuklikiem, i **zwykłe pliki**, takie jak plany i listy. Masz już stronę w folderze? Wybierz **Otwórz istniejący folder**. Zespół pracuje na kopii, a Twoje pliki zostają bez zmian.

Na razie nie powstaną tu sklepy internetowe, konta użytkowników, aplikacje na telefon ani nic, co potrzebuje serwera lub bazy danych.

## Gdy pierwsza wersja jest gotowa

- **Kliknij to, co chcesz zmienić.** W podglądzie wskaż nagłówek albo obrazek i napisz, jak ma być.
- **Napisz do jednego agenta.** Każdy ma pod projektem osobną rozmowę. Poproś Grafika wprost o inne kolory, a Tester i tak sprawdzi zmianę.
- **Miej projekt obok rozmowy.** Panel po prawej ma podgląd, postęp zespołu i pliki projektu. Zwiniesz go, gdy potrzebujesz miejsca.
- **Wróć do wcześniejszej wersji.** Aplikacja trzyma do 15 ostatnich, a powrót też możesz cofnąć.
- **Zobacz projekt jak na telefonie.** Podgląd ma szerokość komputera i telefonu.
- **Zapytaj, co dalej.** Planista podsuwa kilka następnych kroków.
- **Zajmij się czymś innym.** Windows da znać, gdy zespół skończy albo o coś zapyta.
- **Ustaw rutynę.** To wiadomość, która sama wychodzi do zespołu o stałej porze, na przykład w każdy poniedziałek o 9. Działa tylko przy otwartej aplikacji. Gdy pora minęła, aplikacja najpierw pyta.
- **Szukaj i przypinaj.** Szukanie obejmuje nazwy projektów i rozmowy, a najważniejsze projekty przypniesz na górze.
- **Zabierz projekt ze sobą.** Zapisz go jako ZIP, żeby wysłać komuś albo wrzucić na dowolny hosting.

![Kliknięcie nagłówka strony, żeby go zmienić](images/point.png)

## Instalacja

Potrzebujesz:

- Windowsa 10 lub 11, 64-bitowego
- płatnego planu Claude, który obejmuje Claude Code, na przykład Pro albo Max
- programu [Claude Code](https://claude.com/claude-code). Jeśli go nie masz, OpenBlips otworzy oficjalny instalator.

Potem:

1. Otwórz [najnowsze wydanie](https://github.com/OpenBlips/openblips/releases/latest) i pobierz plik `OpenBlips-Setup`.
2. Uruchom go. Windows może pokazać ostrzeżenie, bo instalator nie jest jeszcze podpisany. Wybierz **Więcej informacji**, potem **Uruchom mimo to**.
3. Przy pierwszym uruchomieniu aplikacja przedstawi zespół i sprawdzi połączenie z Claude.
4. Napisz, co chcesz zrobić.

**Aktualizacje** pobierają się same, także wtedy, gdy OpenBlips jest otwarty. Gdy nowa wersja jest gotowa, po lewej pojawia się karta. Nic się nie zainstaluje, dopóki nie wybierzesz **Zaktualizuj**. Okno zostaje na ekranie, a Ty wracasz do tego samego projektu i niewysłanego tekstu. Jeśli zespół pracuje, aktualizacja poczeka.

## Co mogą agenci i co wychodzi z komputera

| | Co się dzieje |
|---|---|
| **Pliki w folderze projektu** | Agenci czytają je i zmieniają swobodnie. |
| **Pliki poza nim** | Agent musi zapytać, a Ty pozwalasz albo nie. |
| **Polecenia i programy** | Uruchamiają je tylko agenci, którzy tego potrzebują, na przykład Narzędziowiec. Przed poleceniem, które wygląda na ryzykowne, aplikacja pyta Ciebie. To ostrzeżenie, a nie gwarancja. |
| **Internet** | Szukają w nim tylko agenci, którzy tego potrzebują, na przykład Badacz. Możesz to wyłączyć dla wszystkich. |
| **Twoje konto Claude** | Logujesz się przez Claude Code. OpenBlips nie widzi Twojego hasła. |
| **Do Anthropic** | Trafiają Twoje wiadomości, załączniki i pliki projektu, przez Claude Code, z Twojego konta. |
| **Twój głos** | Mowa zamienia się w tekst na Twoim komputerze. Nagrania nie są zapisywane ani nigdzie wysyłane. Przed pierwszym dyktowaniem aplikacja pyta o zgodę na pobranie modelu mowy (672 MB) z Hugging Face. |
| **Do GitHuba** | Trafia pytanie o nową wersję aplikacji i jej pobranie. Gdy dodajesz skill z linku, także prośba o ten skill. |
| **Do nas** | Nic. OpenBlips nie ma własnych kont, serwera ani statystyk. |

Chcesz zatwierdzać wszystko? W **Ustawieniach**, w dziale **Praca**, wybierz dostęp **Pytaj za każdym razem**.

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
Gra o kocie powstała w 10 minut. Strona o roślinach zajęła zespołowi około 6 minut pracy. Większe projekty i rundy poprawek trwają dłużej.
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

To wczesna wersja i coś może się zepsuć. [Napisz zgłoszenie](https://github.com/OpenBlips/openblips/issues): o co prosiłeś lub prosiłaś zespół, co się stało i jaką masz wersję. Zgłoszenia są publiczne, więc pomiń prywatne dane.

## Licencja

Kod jest jawny na licencji [PolyForm Noncommercial 1.0.0](LICENSE.md). Prywatnie, do nauki, w szkole i w organizacji charytatywnej używasz OpenBlips za darmo. To nie jest licencja open source, bo nie pozwala na użytek komercyjny. Do użytku w firmie potrzebujesz osobnej licencji: [napisz zgłoszenie](https://github.com/OpenBlips/openblips/issues).

Czcionki, ikony i biblioteki innych autorów mają własne licencje, wypisane w [NOTICE.md](NOTICE.md).

OpenBlips to niezależny projekt. Anthropic go nie tworzy, nie poleca i nie wspiera. Claude jest znakiem towarowym Anthropic.
