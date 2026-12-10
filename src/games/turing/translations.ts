import type { Locale } from "@/lib/i18n";
import type { AbortReason, ErrorCode, Kind } from "./types";

type TuringTexts = {
  title: string;
  description: string;
  back: string;
  loading: string;
  errors: Record<ErrorCode | "network", string>;

  gate: {
    title: string;
    lead: string;
    codeLabel: string;
    submit: string;
    adminToggle: string;
    adminPassword: string;
    adminSubmit: string;
  };

  lobby: {
    howTitle: string;
    how: string[];
    pointsTitle: string;
    points: string[];
    start: string;
    workshop: (label: string) => string;
    adminAccess: string;
    adminPanel: string;
    leaveAccess: string;
  };

  account: {
    loggedInAs: (name: string) => string;
    score: (n: number) => string;
    unsaved: (n: number) => string;
    saveHint: string;
    login: string;
    signup: string;
    logout: string;
    username: string;
    password: string;
    passwordHint: string;
    usernameHint: string;
  };

  searching: { title: string; lead: string; cancel: string };

  countdown: { found: string; rules: string[] };

  chat: {
    timeLeft: string;
    yourTurn: string;
    theirTurn: string;
    placeholderMine: string;
    placeholderTheirs: string;
    send: string;
    leave: string;
    leaveConfirm: string;
    empty: string;
    you: string;
    them: string;
    hurry: string;
  };

  guess: { question: string; human: string; ai: string; waiting: string; timeLeft: string };

  result: {
    youMet: Record<Kind, string>;
    yourGuess: (guess: Kind | null) => string;
    correct: string;
    wrong: string;
    theyThought: (guess: Kind | null) => string;
    points: (n: number) => string;
    pointsCorrect: string;
    pointsFooled: string;
    again: string;
    showChat: string;
    hideChat: string;
    kind: Record<Kind, string>;
  };

  aborted: Record<AbortReason, string> & { title: string; again: string; back: string };
};

export const TURING_TEXTS: Record<Locale, TuringTexts> = {
  de: {
    title: "Mensch oder Maschine?",
    description:
      "Chatte drei Minuten lang mit jemandem, den du nicht kennst. Ist es ein anderer Mensch aus dem Workshop oder eine KI?",
    back: "Alle Spiele",
    loading: "Lädt …",
    errors: {
      network: "Keine Verbindung zum Server. Versuch es gleich nochmal.",
      "bad-request": "Das hat nicht geklappt.",
      "no-access": "Du brauchst einen Workshop-Code.",
      "invalid-code": "Diesen Code gibt es nicht oder er ist abgelaufen.",
      "code-used-up": "Mit diesem Code wurden schon alle Spiele gespielt.",
      "wrong-password": "Falsches Passwort.",
      "too-many-attempts": "Zu viele Versuche. Warte ein paar Minuten.",
      "username-taken": "Dieser Name ist schon vergeben.",
      "invalid-username": "Der Name braucht 3 bis 20 Zeichen: Buchstaben, Zahlen, _ . -",
      "invalid-password": "Das Passwort braucht mindestens 8 Zeichen.",
      "wrong-login": "Name oder Passwort stimmt nicht.",
      "not-your-turn": "Warte, bis du dran bist.",
      "not-admin": "Nur für Admins.",
    },
    gate: {
      title: "Workshop-Code",
      lead: "Dieses Spiel nutzt ein echtes Sprachmodell. Deshalb brauchst du einen Code von deinem Workshop.",
      codeLabel: "Code",
      submit: "Los geht's",
      adminToggle: "Admin-Zugang",
      adminPassword: "Admin-Passwort",
      adminSubmit: "Als Admin anmelden",
    },
    lobby: {
      howTitle: "So geht's",
      how: [
        "Du wirst zufällig mit jemandem verbunden: mit einem anderen Menschen aus dem Workshop oder mit einer KI.",
        "Ihr chattet drei Minuten lang abwechselnd. Für jede Nachricht hast du 25 Sekunden. Wer zu lange braucht, beendet das Spiel für beide.",
        "Danach rätst du: Mensch oder KI?",
      ],
      pointsTitle: "Punkte",
      points: ["1 Punkt, wenn du richtig rätst.", "1 Punkt, wenn dein menschliches Gegenüber dich für eine KI hält."],
      start: "Spiel starten",
      workshop: (label) => `Workshop: ${label}`,
      adminAccess: "Admin-Zugang",
      adminPanel: "Codes verwalten",
      leaveAccess: "Anderen Code eingeben",
    },
    account: {
      loggedInAs: (name) => `Angemeldet als ${name}`,
      score: (n) => `${n} ${n === 1 ? "Punkt" : "Punkte"}`,
      unsaved: (n) => `${n} ${n === 1 ? "Punkt" : "Punkte"}, noch nicht gespeichert`,
      saveHint: "Melde dich an oder erstelle ein Konto, damit deine Punkte gespeichert werden.",
      login: "Anmelden",
      signup: "Konto erstellen",
      logout: "Abmelden",
      username: "Name",
      password: "Passwort",
      passwordHint: "Mindestens 8 Zeichen",
      usernameHint: "Wird nie deinem Gegenüber gezeigt",
    },
    searching: {
      title: "Suche Gegenüber …",
      lead: "Gleich geht's los. Mensch oder KI? Das erfährst du erst am Ende.",
      cancel: "Abbrechen",
    },
    countdown: {
      found: "Gegenüber gefunden!",
      rules: ["3 Minuten chatten", "25 Sekunden pro Nachricht", "Dann raten: Mensch oder KI?"],
    },
    chat: {
      timeLeft: "Restzeit",
      yourTurn: "Du bist dran",
      theirTurn: "Dein Gegenüber schreibt …",
      placeholderMine: "Deine Nachricht …",
      placeholderTheirs: "Warte auf die Antwort …",
      send: "Senden",
      leave: "Verlassen",
      leaveConfirm: "Spiel wirklich verlassen? Es endet dann auch für dein Gegenüber.",
      empty: "Sag hallo!",
      you: "Du",
      them: "Gegenüber",
      hurry: "Schnell!",
    },
    guess: {
      question: "Mensch oder KI?",
      human: "Mensch",
      ai: "KI",
      waiting: "Warte auf dein Gegenüber …",
      timeLeft: "Zeit zum Raten",
    },
    result: {
      youMet: { human: "Du hast mit einem Menschen gechattet!", ai: "Du hast mit einer KI gechattet!" },
      yourGuess: (g) => (g ? `Dein Tipp: ${g === "human" ? "Mensch" : "KI"}` : "Du hast nicht geraten."),
      correct: "Richtig!",
      wrong: "Daneben!",
      theyThought: (g) =>
        g === "ai"
          ? "Dein Gegenüber hielt dich für eine KI."
          : g === "human"
            ? "Dein Gegenüber hielt dich für einen Menschen."
            : "Dein Gegenüber hat nicht geraten.",
      points: (n) => `+${n} ${n === 1 ? "Punkt" : "Punkte"}`,
      pointsCorrect: "richtig geraten",
      pointsFooled: "für eine KI gehalten",
      again: "Nochmal spielen",
      showChat: "Chat ansehen",
      hideChat: "Chat ausblenden",
      kind: { human: "Mensch", ai: "KI" },
    },
    aborted: {
      title: "Spiel abgebrochen",
      "you-timeout": "Du hast länger als 25 Sekunden für deine Nachricht gebraucht.",
      "they-timeout": "Dein Gegenüber hat nicht rechtzeitig geantwortet.",
      connection: "Die Verbindung zu deinem Gegenüber ist abgebrochen.",
      again: "Neues Spiel",
      back: "Zurück",
    },
  },
  en: {
    title: "Human or Machine?",
    description:
      "Chat for three minutes with someone you don't know. Is it another human from the workshop or an AI?",
    back: "All games",
    loading: "Loading …",
    errors: {
      network: "Can't reach the server. Try again in a moment.",
      "bad-request": "That didn't work.",
      "no-access": "You need a workshop code.",
      "invalid-code": "This code doesn't exist or has expired.",
      "code-used-up": "All games for this code have been played.",
      "wrong-password": "Wrong password.",
      "too-many-attempts": "Too many attempts. Wait a few minutes.",
      "username-taken": "This name is already taken.",
      "invalid-username": "Names need 3 to 20 characters: letters, digits, _ . -",
      "invalid-password": "Passwords need at least 8 characters.",
      "wrong-login": "Name or password is wrong.",
      "not-your-turn": "Wait until it's your turn.",
      "not-admin": "Admins only.",
    },
    gate: {
      title: "Workshop code",
      lead: "This game uses a real language model, so you need a code from your workshop.",
      codeLabel: "Code",
      submit: "Let's go",
      adminToggle: "Admin access",
      adminPassword: "Admin password",
      adminSubmit: "Log in as admin",
    },
    lobby: {
      howTitle: "How it works",
      how: [
        "You are matched at random: with another human from the workshop or with an AI.",
        "You take turns chatting for three minutes. You have 25 seconds for each message. Taking longer ends the game for both of you.",
        "Then you guess: human or AI?",
      ],
      pointsTitle: "Points",
      points: ["1 point for a correct guess.", "1 point if your human opponent thinks you are an AI."],
      start: "Start game",
      workshop: (label) => `Workshop: ${label}`,
      adminAccess: "Admin access",
      adminPanel: "Manage codes",
      leaveAccess: "Enter a different code",
    },
    account: {
      loggedInAs: (name) => `Logged in as ${name}`,
      score: (n) => `${n} ${n === 1 ? "point" : "points"}`,
      unsaved: (n) => `${n} ${n === 1 ? "point" : "points"}, not saved yet`,
      saveHint: "Log in or create an account to save your points.",
      login: "Log in",
      signup: "Create account",
      logout: "Log out",
      username: "Name",
      password: "Password",
      passwordHint: "At least 8 characters",
      usernameHint: "Never shown to your opponent",
    },
    searching: {
      title: "Finding an opponent …",
      lead: "Almost there. Human or AI? You'll only find out at the end.",
      cancel: "Cancel",
    },
    countdown: {
      found: "Opponent found!",
      rules: ["Chat for 3 minutes", "25 seconds per message", "Then guess: human or AI?"],
    },
    chat: {
      timeLeft: "Time left",
      yourTurn: "Your turn",
      theirTurn: "Your opponent is typing …",
      placeholderMine: "Your message …",
      placeholderTheirs: "Waiting for the reply …",
      send: "Send",
      leave: "Leave",
      leaveConfirm: "Really leave? The game ends for your opponent too.",
      empty: "Say hello!",
      you: "You",
      them: "Opponent",
      hurry: "Hurry!",
    },
    guess: {
      question: "Human or AI?",
      human: "Human",
      ai: "AI",
      waiting: "Waiting for your opponent …",
      timeLeft: "Time to guess",
    },
    result: {
      youMet: { human: "You chatted with a human!", ai: "You chatted with an AI!" },
      yourGuess: (g) => (g ? `Your guess: ${g === "human" ? "human" : "AI"}` : "You didn't guess."),
      correct: "Correct!",
      wrong: "Wrong!",
      theyThought: (g) =>
        g === "ai"
          ? "Your opponent thought you were an AI."
          : g === "human"
            ? "Your opponent thought you were a human."
            : "Your opponent didn't guess.",
      points: (n) => `+${n} ${n === 1 ? "point" : "points"}`,
      pointsCorrect: "correct guess",
      pointsFooled: "taken for an AI",
      again: "Play again",
      showChat: "Show chat",
      hideChat: "Hide chat",
      kind: { human: "Human", ai: "AI" },
    },
    aborted: {
      title: "Game dropped",
      "you-timeout": "You took longer than 25 seconds for your message.",
      "they-timeout": "Your opponent didn't reply in time.",
      connection: "The connection to your opponent was lost.",
      again: "New game",
      back: "Back",
    },
  },
};

export type Texts = TuringTexts;
