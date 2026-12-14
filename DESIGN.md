# DESIGN SYSTEM — Madeira Trip Planner (v2, light)

> v1 era "volcanic dark". v2 (giugno 2026) pivota su una direzione **chiara, friendly, photo-forward** ispirata a TripGlide: la foto è la protagonista, l'UI sparisce. Font friendly, non "serio".

## 1. Principio

Light, ariosa, foto a tutta card. L'interfaccia è un telaio neutro (bianco/grigio chiarissimo + near-black) che lascia parlare i paesaggi di Madeira. Niente serif "serio": un solo sans geometrico amichevole, gerarchia per peso e dimensione.

## 2. Palette

| Token | Hex | Ruolo |
|---|---|---|
| `--bg` | `#f5f6f7` | Sfondo pagina (grigio chiarissimo) |
| `--surface` | `#ffffff` | Card, sheet |
| `--surface-2` | `#fbfbfc` | Superfici secondarie |
| `--dark` | `#212529` | Azioni primarie, nav, pill scure, testo |
| `--ink` | `#212529` | Testo primario |
| `--ink-2` | `#6b7280` | Testo secondario |
| `--ink-3` | `#9ca3af` | Disabilitato, hint |
| `--border` | `#e9eaec` | Bordi, divisori |

**Accenti = identità zone Madeira** (pill, dot, marker mappa):
Funchal `#13b7bc` · Sud-Ovest `#e8714a` · Nord-Ovest `#2faa6e` · Nord-Est `#3f9b8c` · Est-Penisola `#c9853f` · Montagna `#7c6fd0`.
Azione like = coral `#e8714a` · super-like/progress = teal `#13b7bc` · conferma = verde.

Ombre soffuse (`shadow-soft/card/float`), mai bordi netti pesanti. Raggi grandi: card `24-28px`, pill `full`.

## 3. Tipografia

**Una sola famiglia: Instrument Sans** (Google Fonts, 400-700, display+body+dati). Geometrica, amichevole, moderna. Gerarchia solo per peso/size:
- Titoli schermo: 700, 26-34px
- Heading card: 600-700, 15-28px
- Body: 400-500, 13-15px
- Dati/meta: 500-600, 11-13px (tabular-nums dove serve)

Niente serif. Niente mono separato.

## 4. Componenti chiave

- **Swipe card**: foto a tutta card (vibe incluse), gradiente scuro dal basso, pill zona/interesse in alto, info-button, titolo+descrizione+meta sul gradiente. `330×460`, raggio `28px`.
- **Bottom nav**: pill scura flottante (`--dark`, `rounded-full`, shadow), 4 icone, attivo = cerchio bianco. Floating, non full-width.
- **Bottoni round bianchi**: heart/back/info/close su foto e superfici.
- **Primary button**: pill scura piena, testo bianco.
- **Plan block**: card bianca, thumbnail foto a sinistra (72px), slot+titolo+meta+provenienza, drag handle.
- **Bonus card**: foto in alto + pill zona + titolo + meta (orizzontale scroll).
- **Detail sheet / Add sheet**: bottom sheet con hero foto + tile dati.

## 5. Motion
- Swipe fly-off 300ms ease-out-quint, drag spring elastico.
- Reveal blocchi `block-in` 360ms.
- `prefers-reduced-motion` → tutto istantaneo.

## 6. Bandi
- No serif (era il problema "troppo serio").
- No tema scuro.
- No card senza foto: **ogni opzione ha la sua foto**.
- No nav full-width piatta: la nav è una pill flottante.
- No gradient text, no glassmorphism decorativo.

> Lo storico v1 (volcanic dark) e i prompt Stitch originali restano in `docs/stitch-prompts.md` come riferimento di processo.
