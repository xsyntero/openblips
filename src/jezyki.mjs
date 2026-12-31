// Wszystkie teksty dla ludzi, po polsku i po angielsku. Korzysta z nich okno i główny proces.
// Silnik zapisuje kody, na przykład ['poprawia', 'style.css'], a dopiero okno zamienia je na zdania w wybranym języku.
const odmiana = (n, jeden, dwa, piec) => `${n} ${n === 1 ? jeden : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? dwa : piec}`;

const pl = {
  nazwaJezyka: 'Polski', dlaAgentow: 'Polish',
  role: {
    planista: { nazwa: 'Planista', komu: 'Planiście', opis: 'Zamienia Twoją prośbę na zadania i rozdaje je zespołowi.', umie: ['Rozmawia z Tobą', 'Układa plan', 'Rozdaje zadania'] },
    budowniczy: { nazwa: 'Budowniczy', komu: 'Budowniczemu', opis: 'Tworzy i zmienia pliki strony.', umie: ['Pisze strony', 'Dobiera ikony i czcionki', 'Naprawia usterki'] },
    programista: { nazwa: 'Programista', komu: 'Programiście', opis: 'Pisze grę: zasady, sterowanie i poziomy.', umie: ['Pisze gry', 'Ustawia sterowanie i poziomy', 'Naprawia usterki'] },
    grafik: { nazwa: 'Grafik', komu: 'Grafikowi', opis: 'Dopracowuje wygląd: kolory, rysunki i animacje.', umie: ['Ogląda projekt na ekranie', 'Poprawia kolory i rysunki', 'Dobiera ikony i czcionki'] },
    tester: { nazwa: 'Tester', komu: 'Testerowi', opis: 'Otwiera projekt jak zwykły użytkownik i sprawdza, czy działa.', umie: ['Klika i wypełnia jak człowiek', 'Sprawdza telefon i komputer', 'Bada czytelność'] },
  },
  podglad: { strona: 'Zobacz stronę', gra: 'Zagraj', inne: 'Zobacz wynik' },
  uwagaInne: 'Nie mam jeszcze gotowego zestawu do takiego projektu. Spróbuję zespołem ogólnym, który umie zrobić coś działającego w przeglądarce. Wynik może być słabszy.',
  /* Kroki: [co robi teraz, co zrobił] */
  krok: {
    pisze: (p, n) => [`pisze ${p}${n > 20 ? ` (${n} linii)` : ''}`, `napisał ${p}`], zapisuje: p => [`zapisuje ${p}`, `zapisał ${p}`], poprawia: p => [`poprawia ${p}`, `poprawił ${p}`], czyta: p => [`czyta ${p}`, `przeczytał ${p}`],
    przeglada: () => ['przegląda pliki projektu', 'przejrzał pliki projektu'], otwieraTel: () => ['otwiera projekt na telefonie', 'otworzył projekt na telefonie'], otwieraKomp: () => ['otwiera projekt na komputerze', 'otworzył projekt na komputerze'],
    klika: e => [`klika „${e}”`, `kliknął „${e}”`], trzyma: e => [`przytrzymuje „${e}”`, `przytrzymał „${e}”`], wypelnia: e => [`wypełnia pole „${e}”`, `wypełnił pole „${e}”`], klawisze: () => ['steruje klawiaturą', 'sterował klawiaturą'],
    ikony: () => ['dobiera ikony', 'dobrał ikony'], czcionka: n => [`dodaje czcionkę ${n}`, `dodał czcionkę ${n}`], czytelnosc: () => ['bada czytelność', 'zbadał czytelność'], ekran: () => ['ogląda ekran', 'obejrzał ekran'],
  },
  teraz: {
    czeka: () => 'Czeka na Twoją wiadomość', czekaOdp: () => 'Czeka na Twoje odpowiedzi', czekaStart: () => 'Czeka na Twój start', czekaZgoda: () => 'Czeka na Twoją zgodę', czekaZadanie: () => 'Czeka na zadanie', zatrzymany: () => 'Zatrzymany', pracuje: () => 'Pracuje',
    podsumowuje: () => 'Podsumowuje pracę', czytaWiad: () => 'Czyta Twoją wiadomość', czytaUwagi: () => 'Czyta uwagi Testera', czytaZadanie: () => 'Czyta zadanie', obmysla: () => 'Obmyśla, jak to zrobić', mysli: () => 'zastanawia się, co dalej', zatwierdzil: () => 'Zatwierdził pracę', usterki: () => 'Znalazł usterki', oddal: () => 'Oddał pracę',
    oddalZadanie: k => `Oddał zadanie ${pl.role[k].komu}`, oddalPrace: k => `Oddał pracę ${pl.role[k].komu}`, odeslal: k => `Odesłał poprawkę ${pl.role[k].komu}`,
  },
  info: {
    zamknieta: 'Praca przerwała się, bo aplikacja została zamknięta. Kliknij Wznów, żeby zespół dokończył.', pozniej: 'Planista odpowie, gdy zespół skończy bieżące zadanie.', zatrzymany: 'Zespół zatrzymany. Możesz wznowić albo napisać, co zmienić.',
    kluczApi: 'Uwaga: Claude Code używa na tym komputerze klucza API, a nie subskrypcji. Praca zespołu może być osobno płatna.',
  },
  blad: { folder: 'Nie ma już folderu tego projektu na dysku.', nieOddal: k => `${pl.role[k].nazwa} nie oddał pracy.`, przeciazenie: 'Serwery Claude są teraz przeciążone.', inny: 'Claude Code zakończył pracę błędem.' },
  zgody: { Write: 'zapisać plik spoza projektu', Edit: 'zmienić plik spoza projektu', Read: 'przeczytać plik spoza projektu', Glob: 'przejrzeć folder spoza projektu', Grep: 'przeszukać folder spoza projektu' },
  /* Stany */
  stan: { pracuje: 'pracuje', pyta: 'pyta Cię', 'skończył': 'skończył', zatrzymany: 'zatrzymany', czeka: 'czeka' },
  fazy: { stop: 'Zatrzymany', limit: 'Czeka na odnowienie limitu', blad: 'Praca przerwana' },
  czekaNaOdp: 'Czeka na Twoją odpowiedź', czekaNaCiebie: 'Czeka na Ciebie', czekaNaWiad: 'Czeka na Twoją wiadomość', pracuje: n => (n ? `Pracuje ${n}` : 'Pracuje zespół'), gotowy: 'Gotowy', gotowe: 'Gotowe',
  wczoraj: 'wczoraj', kroki: n => odmiana(n, 'krok', 'kroki', 'kroków'),
  /* Lewa kolumna */
  projekty: 'Projekty', nowyProjekt: 'Nowy projekt', brakProjektow: 'Tu pojawią się Twoje projekty.', nazwaProjektu: 'Nazwa projektu', nowe: 'nowe', opcje: n => `Opcje projektu ${n}`, zmienNazwe: 'Zmień nazwę', pokazPliki: 'Pokaż pliki', usunProjekt: 'Usuń projekt', cofnij: 'Cofnij',
  wersjaGotowa: 'Nowa wersja jest gotowa', wersjaOpis: 'Zainstaluje się, gdy zamkniesz aplikację. Możesz też zrobić to teraz.', uruchomPonownie: 'Uruchom ponownie',
  archiwum: 'Archiwum', usuniete: 'Usunięte projekty', usunieteOpis: 'Nic nie znika na dobre. Każdy projekt możesz przywrócić.', usuniety: k => `Usunięty: ${k}`, przywroc: 'Przywróć', przywrocCo: n => `Przywróć ${n}`,
  wArchiwum: n => `„${n}” jest w archiwum.`, nieUsunieto: 'Nie udało się usunąć projektu.', plikiZajete: 'Nie udało się przenieść projektu, bo jakiś program używa jego plików. Zamknij je i spróbuj jeszcze raz.', nieCofnieto: 'Nie udało się przywrócić projektu. Jego pliki są w folderze archiwum.', brakPlikow: 'Nie ma już plików tego projektu na dysku.',
  ustawienia: 'Ustawienia', ustawieniaOpis: 'Zmiany działają od razu.', jezyk: 'Język aplikacji', jakWindows: 'Jak w Windowsie', jezykOpis: 'Agenci odpowiadają w języku, w którym do nich piszesz.', wersja: 'Wersja',
  /* Prawa kolumna */
  calyZespol: 'Cały zespół', poznaj: 'Poznaj zespół', zespolProjektu: 'Zespół projektu', zamknij: 'Zamknij', zamknijPanel: 'Zamknij panel', pokazWatek: n => `Pokaż wątek: ${n}`, kartaAgenta: (n, s) => `${n}, ${s}. Pokaż wątek`, maZadanie: 'Ma teraz zadanie',
  etapyWszystkie: 'Wszystkie etapy gotowe', etapy: (n, z) => `Gotowe etapy: ${n} z ${z}`, wybierzeZNich: 'Planista wybierze z nich tych, których potrzebuje Twój projekt.', dobierzeReszte: 'Planista dobierze resztę zespołu, gdy ustalicie plan.',
  zwin: 'Zwiń', czytajCalosc: 'Czytaj całość', dostalPoprawke: 'Dostał poprawkę od:', dostalZadanie: 'Dostał zadanie od:', odeslalPoprawke: 'Odesłał poprawkę', przekazalDalej: 'Przekazał dalej', wykonal: n => `Wykonał ${pl.kroki(n)}`, zaczynaD: 'Zaczyna', zapytal: 'Zapytał Cię', zaproponowal: 'Zaproponował zespół i plan',
  poprosilO: c => `Poprosił o zgodę: ${c}.`, ogloszony: 'Ogłosił wynik', teraz_: 'Teraz', dolaczy: 'Dołączy, gdy będzie potrzebny', czasPracy: 'Czas pracy', model: 'Model', tuZobaczysz: n => `Tu zobaczysz, co ${n} dostał, co robi i co oddał.`,
  /* Rozmowa */
  rozmowa: 'Rozmowa zespołu', wybierz: 'Wybierz za mnie', inna: 'Inna odpowiedź', wlasna: p => `Własna odpowiedź: ${p}`, twoja: 'Twoja odpowiedź', dalej: 'Dalej', propozycjaPrzerwana: 'Propozycja zespołu przerwana.', poprawiaPlan: 'Planista poprawia plan.', takiZespol: 'Taki zespół to zrobi', zaczynamy: 'Zaczynamy', zmienZespol: 'Zmień zespół',
  odeslal: ' odesłał poprawkę ', przekazal: ' przekazał zadanie ', oddal: ' oddał pracę ', doPoprawki: n => (n === 1 ? 'Jedna rzecz do poprawki' : `Do poprawki: ${n}`), gotoweGdy: n => `Gotowe, gdy (${n})`, zaczyna: 'zaczyna', miniatura: 'Miniatura gotowego projektu', wartoWiedziec: 'Warto wiedzieć',
  pozwolono: 'Pozwolono', niePozwolono: 'Nie pozwolono', prosiOZgode: ' prosi o zgodę', chce: c => `Chce ${c}`, pozwol: 'Pozwól', niePozwalaj: 'Nie pozwalaj',
  limitTytul: 'Skończył się limit Twojej subskrypcji Claude', odnowi: k => `Odnowi się: ${k}. `, limitOpis: 'Praca jest zapisana. Kliknij wtedy Wznów.', logowanieTytul: 'Trzeba zalogować się jeszcze raz', wylogowany: 'Claude Code wylogował się z Twojego konta. Zaloguj się, a potem kliknij Wznów.', zaloguj: 'Zaloguj się', przerwaneTytul: 'Coś przerwało pracę zespołu', sprobuj: 'Kliknij Wznów, żeby spróbować jeszcze raz.',
  pomysly: ['Strona o moich roślinach', 'Gra, w której kot łapie ryby', 'Kalkulator, ile farby kupić na pokój'], dodajZdjecia: 'Dodaj zdjęcia', upusc: 'Upuść zdjęcia tutaj', usunZdjecie: n => `Usuń zdjęcie ${n}`, zdjecie: 'Dodane zdjęcie', zlyPlik: n => `Nie umiem otworzyć pliku „${n}”. Dodaj zdjęcie JPG, PNG albo WebP.`, zaDuzo: 'Naraz możesz dodać najwyżej 8 zdjęć.',
  wskaz: 'Wskaż, co zmienić', wskazOpis: 'Kliknij to, co chcesz zmienić', coZmienic: 'Co tu zmienić?', wskazane: n => `Wskazane: ${n || 'miejsce w projekcie'}`, anuluj: 'Anuluj', coDalej: 'Co dalej?', wrocDoWersji: 'Wróć do tej wersji', przywroconoWersje: k => `Projekt wrócił do wersji z: ${k}`, cofnietoPowrot: 'Projekt jest znów taki jak przed powrotem', wersjaZajeta: 'Nie udało się zmienić wersji, bo jakiś program używa plików projektu. Zamknij go i spróbuj jeszcze raz.',
  zapiszZip: 'Zapisz jako ZIP', zipGotowy: 'Kopia projektu jest zapisana. Po rozpakowaniu wystarczy otworzyć plik index.html.', zipBlad: 'Nie udało się zapisać kopii. Spróbuj w innym folderze.',
  powiadomienia: 'Powiadomienia', powiadomieniaOpis: 'Windows da znać, gdy zespół skończy albo o coś zapyta, a okno będzie schowane.', wlaczone: 'Włączone', wylaczone: 'Wyłączone', powGotowe: 'Gotowe. Zobacz, co powstało.', powPyta: 'Zespół czeka na Twoją odpowiedź.', powOdpowiedz: 'Planista odpisał.',
  powitanie: 'Napisz, co chcesz zbudować', powitanieOpis: 'Zespół ustali z Tobą plan, zbuduje projekt i sprawdzi, czy wszystko działa.', pisze: 'pisze', pracujeL: 'pracuje',
  najnowsze: 'Najnowsze wiadomości', wiadomosc: 'Wiadomość do zespołu', napisz: 'Napisz do zespołu', naPrzyklad: 'Na przykład: strona o moich roślinach', wznow: 'Wznów', stop: 'Stop', wyslij: 'Wyślij',
  /* Ekrany na wierzchu */
  potrzebny: 'Potrzebny jest Claude Code', potrzebnyOpis: 'Zespół pracuje na oficjalnym programie Claude Code i Twojej subskrypcji Claude. Zainstaluj go i wróć tutaj.', zalogujSie: 'Zaloguj się do Claude Code', zalogujOpis: 'Logowanie otworzy się w osobnym oknie, a potem w przeglądarce. Ta aplikacja nie widzi Twojego hasła.', otworzStrone: 'Otwórz stronę Claude Code', sprawdzam: 'Sprawdzam', sprawdz: 'Sprawdź ponownie',
  podgladProjektu: 'Podgląd projektu', wroc: 'Wróć do rozmowy', szerokosc: 'Szerokość podglądu', komputer: 'Komputer', telefon: 'Telefon', odswiez: 'Odśwież', wPrzegladarce: 'Otwórz w przeglądarce', ukryjZespol: 'Ukryj zespół', pokazZespol: 'Pokaż zespół',
  zacielo: 'Okno się zacięło', zacieloOpis: 'Twoje projekty są zapisane, a zespół pracuje dalej. Wczytaj okno jeszcze raz.', wczytaj: 'Wczytaj ponownie',
  /* Główny proces */
  logowanieOkno: 'Logowanie do Claude Code', jeszczePracuje: n => `Zespół jeszcze pracuje: ${n}`, jeszczePracuja: n => `Zespoły jeszcze pracują: ${n}`, poZamknieciu: 'Po zamknięciu praca się zatrzyma. Gdy wrócisz, klikniesz Wznów i zespół dokończy.', zamknijO: 'Zamknij', zostaje: 'Zostaję',
};

const en = {
  nazwaJezyka: 'English', dlaAgentow: 'English',
  role: {
    planista: { nazwa: 'Planner', komu: 'Planner', opis: 'Turns your request into tasks and hands them to the team.', umie: ['Talks with you', 'Makes the plan', 'Hands out tasks'] },
    budowniczy: { nazwa: 'Builder', komu: 'Builder', opis: 'Creates and changes the website files.', umie: ['Builds pages', 'Picks icons and fonts', 'Fixes problems'] },
    programista: { nazwa: 'Coder', komu: 'Coder', opis: 'Writes the game: rules, controls and levels.', umie: ['Writes games', 'Sets up controls and levels', 'Fixes problems'] },
    grafik: { nazwa: 'Artist', komu: 'Artist', opis: 'Polishes the look: colors, drawings and animations.', umie: ['Looks at the project on screen', 'Improves colors and drawings', 'Picks icons and fonts'] },
    tester: { nazwa: 'Tester', komu: 'Tester', opis: 'Opens the project like a regular user and checks that it works.', umie: ['Clicks and types like a person', 'Checks phone and computer', 'Checks readability'] },
  },
  podglad: { strona: 'See the website', gra: 'Play', inne: 'See the result' },
  uwagaInne: "I don't have a ready-made team for this kind of project yet. I'll try a general team that can make something that works in a browser. The result may be weaker.",
  krok: {
    pisze: (p, n) => [`writing ${p}${n > 20 ? ` (${n} lines)` : ''}`, `wrote ${p}`], zapisuje: p => [`saving ${p}`, `saved ${p}`], poprawia: p => [`editing ${p}`, `edited ${p}`], czyta: p => [`reading ${p}`, `read ${p}`],
    przeglada: () => ['looking through the project files', 'looked through the project files'], otwieraTel: () => ['opening the project on a phone', 'opened the project on a phone'], otwieraKomp: () => ['opening the project on a computer', 'opened the project on a computer'],
    klika: e => [`clicking “${e}”`, `clicked “${e}”`], trzyma: e => [`holding “${e}”`, `held “${e}”`], wypelnia: e => [`filling in “${e}”`, `filled in “${e}”`], klawisze: () => ['using the keyboard', 'used the keyboard'],
    ikony: () => ['picking icons', 'picked icons'], czcionka: n => [`adding the ${n} font`, `added the ${n} font`], czytelnosc: () => ['checking readability', 'checked readability'], ekran: () => ['looking at the screen', 'looked at the screen'],
  },
  teraz: {
    czeka: () => 'Waiting for your message', czekaOdp: () => 'Waiting for your answers', czekaStart: () => 'Waiting for you to start', czekaZgoda: () => 'Waiting for your permission', czekaZadanie: () => 'Waiting for a task', zatrzymany: () => 'Paused', pracuje: () => 'Working',
    podsumowuje: () => 'Summing up the work', czytaWiad: () => 'Reading your message', czytaUwagi: () => "Reading the Tester's notes", czytaZadanie: () => 'Reading the task', obmysla: () => 'Working out how to do it', mysli: () => 'thinking about what to do next', zatwierdzil: () => 'Approved the work', usterki: () => 'Found problems', oddal: () => 'Finished the work',
    oddalZadanie: k => `Handed the task to ${en.role[k].nazwa}`, oddalPrace: k => `Passed the work to ${en.role[k].nazwa}`, odeslal: k => `Sent fixes back to ${en.role[k].nazwa}`,
  },
  info: {
    zamknieta: 'Work stopped because the app was closed. Click Resume and the team will finish.', pozniej: 'Planner will reply when the team finishes the current task.', zatrzymany: 'The team is paused. You can resume, or write what to change.',
    kluczApi: 'Note: Claude Code on this computer uses an API key, not a subscription. The team’s work may be billed separately.',
  },
  blad: { folder: 'This project’s folder is no longer on the disk.', nieOddal: k => `${en.role[k].nazwa} didn't hand in the work.`, przeciazenie: 'Claude’s servers are overloaded right now.', inny: 'Claude Code stopped with an error.' },
  zgody: { Write: 'save a file outside the project', Edit: 'change a file outside the project', Read: 'read a file outside the project', Glob: 'browse a folder outside the project', Grep: 'search a folder outside the project' },
  stan: { pracuje: 'working', pyta: 'needs you', 'skończył': 'done', zatrzymany: 'paused', czeka: 'waiting' },
  fazy: { stop: 'Paused', limit: 'Waiting for the limit to reset', blad: 'Work interrupted' },
  czekaNaOdp: 'Waiting for your answer', czekaNaCiebie: 'Waiting for you', czekaNaWiad: 'Waiting for your message', pracuje: n => (n ? `${n} is working` : 'The team is working'), gotowy: 'Ready', gotowe: 'Ready',
  wczoraj: 'yesterday', kroki: n => `${n} ${n === 1 ? 'step' : 'steps'}`,
  projekty: 'Projects', nowyProjekt: 'New project', brakProjektow: 'Your projects will show up here.', nazwaProjektu: 'Project name', nowe: 'new', opcje: n => `Options for ${n}`, zmienNazwe: 'Rename', pokazPliki: 'Show files', usunProjekt: 'Delete project', cofnij: 'Undo',
  wersjaGotowa: 'A new version is ready', wersjaOpis: 'It will install when you close the app. You can also do it now.', uruchomPonownie: 'Restart now',
  archiwum: 'Archive', usuniete: 'Deleted projects', usunieteOpis: 'Nothing is gone for good. You can restore any project.', usuniety: k => `Deleted: ${k}`, przywroc: 'Restore', przywrocCo: n => `Restore ${n}`,
  wArchiwum: n => `“${n}” is in the archive.`, nieUsunieto: 'The project could not be deleted.', plikiZajete: 'The project could not be moved because another program is using its files. Close them and try again.', nieCofnieto: 'The project could not be restored. Its files are in the archive folder.', brakPlikow: 'This project’s files are no longer on the disk.',
  ustawienia: 'Settings', ustawieniaOpis: 'Changes apply right away.', jezyk: 'App language', jakWindows: 'Same as Windows', jezykOpis: 'Agents reply in the language you write to them in.', wersja: 'Version',
  calyZespol: 'Whole team', poznaj: 'Meet the team', zespolProjektu: 'Project team', zamknij: 'Close', zamknijPanel: 'Close panel', pokazWatek: n => `Show thread: ${n}`, kartaAgenta: (n, s) => `${n}, ${s}. Show thread`, maZadanie: 'Has the task now',
  etapyWszystkie: 'All stages done', etapy: (n, z) => `Stages done: ${n} of ${z}`, wybierzeZNich: 'Planner will pick the ones your project needs.', dobierzeReszte: 'Planner will pick the rest of the team once you agree on a plan.',
  zwin: 'Show less', czytajCalosc: 'Read all', dostalPoprawke: 'Got fixes from', dostalZadanie: 'Got the task from', odeslalPoprawke: 'Sent fixes back', przekazalDalej: 'Passed it on', wykonal: n => `Did ${en.kroki(n)}`, zaczynaD: 'Starting', zapytal: 'Asked you', zaproponowal: 'Suggested a team and a plan',
  poprosilO: c => `Asked for permission to ${c}.`, ogloszony: 'Announced the result', teraz_: 'Now', dolaczy: 'Will join when needed', czasPracy: 'Work time', model: 'Model', tuZobaczysz: n => `Here you’ll see what ${n} got, is doing and handed over.`,
  rozmowa: 'Team conversation', wybierz: 'Choose for me', inna: 'Something else', wlasna: p => `Your own answer: ${p}`, twoja: 'Your answer', dalej: 'Continue', propozycjaPrzerwana: 'The team suggestion was interrupted.', poprawiaPlan: 'Planner is updating the plan.', takiZespol: 'This team will do it', zaczynamy: 'Let’s start', zmienZespol: 'Change team',
  odeslal: ' sent fixes back to ', przekazal: ' handed the task to ', oddal: ' passed the work to ', doPoprawki: n => (n === 1 ? 'One thing to fix' : `Things to fix: ${n}`), gotoweGdy: n => `Done when (${n})`, zaczyna: 'starting', miniatura: 'Thumbnail of the finished project', wartoWiedziec: 'Good to know',
  pozwolono: 'Allowed', niePozwolono: 'Not allowed', prosiOZgode: ' is asking for permission', chce: c => `Wants to ${c}`, pozwol: 'Allow', niePozwalaj: 'Don’t allow',
  limitTytul: 'You’ve reached your Claude subscription limit', odnowi: k => `It resets: ${k}. `, limitOpis: 'Your work is saved. Click Resume then.', logowanieTytul: 'You need to sign in again', wylogowany: 'Claude Code signed out of your account. Sign in, then click Resume.', zaloguj: 'Sign in', przerwaneTytul: 'Something interrupted the team', sprobuj: 'Click Resume to try again.',
  pomysly: ['A website about my plants', 'A game where a cat catches fish', 'A calculator for how much paint a room needs'], dodajZdjecia: 'Add photos', upusc: 'Drop photos here', usunZdjecie: n => `Remove photo ${n}`, zdjecie: 'Added photo', zlyPlik: n => `“${n}” can’t be opened. Add a JPG, PNG or WebP photo.`, zaDuzo: 'You can add up to 8 photos at a time.',
  wskaz: 'Show what to change', wskazOpis: 'Click what you want to change', coZmienic: 'What should change here?', wskazane: n => `Pointed at: ${n || 'a place in the project'}`, anuluj: 'Cancel', coDalej: 'What next?', wrocDoWersji: 'Go back to this version', przywroconoWersje: k => `The project went back to the version from ${k}`, cofnietoPowrot: 'The project is back to how it was before', wersjaZajeta: 'The version could not be changed because another program is using the project’s files. Close it and try again.',
  zapiszZip: 'Save as ZIP', zipGotowy: 'A copy of the project is saved. Unpack it and open index.html.', zipBlad: 'The copy could not be saved. Try another folder.',
  powiadomienia: 'Notifications', powiadomieniaOpis: 'Windows will tell you when the team finishes or has a question while the window is hidden.', wlaczone: 'On', wylaczone: 'Off', powGotowe: 'It’s ready. See what the team made.', powPyta: 'The team is waiting for your answer.', powOdpowiedz: 'Planner replied.',
  powitanie: 'Tell us what you want to build', powitanieOpis: 'The team will agree on a plan with you, build the project and check that everything works.', pisze: 'is writing', pracujeL: 'is working',
  najnowsze: 'Latest messages', wiadomosc: 'Message to the team', napisz: 'Write to the team', naPrzyklad: 'For example: a website about my plants', wznow: 'Resume', stop: 'Stop', wyslij: 'Send',
  potrzebny: 'You need Claude Code', potrzebnyOpis: 'The team runs on the official Claude Code program and your Claude subscription. Install it and come back here.', zalogujSie: 'Sign in to Claude Code', zalogujOpis: 'Sign-in opens in a separate window and then in your browser. This app never sees your password.', otworzStrone: 'Open the Claude Code page', sprawdzam: 'Checking', sprawdz: 'Check again',
  podgladProjektu: 'Project preview', wroc: 'Back to the conversation', szerokosc: 'Preview width', komputer: 'Computer', telefon: 'Phone', odswiez: 'Reload', wPrzegladarce: 'Open in browser', ukryjZespol: 'Hide team', pokazZespol: 'Show team',
  zacielo: 'The window got stuck', zacieloOpis: 'Your projects are saved and the team keeps working. Load the window again.', wczytaj: 'Load again',
  logowanieOkno: 'Claude Code sign-in', jeszczePracuje: n => `The team is still working: ${n}`, jeszczePracuja: n => `Teams still working: ${n}`, poZamknieciu: 'Work will stop when you close the app. When you come back, click Resume and the team will finish.', zamknijO: 'Close', zostaje: 'Stay',
};
export const JEZYKI = { pl, en };
