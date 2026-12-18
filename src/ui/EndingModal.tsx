import { gameStore, WORLD_INDEX } from '../core/store';
import { renderTemplateText } from '../core/template';
import type { GameState } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';

interface EndingModalProps {
  state: GameState;
}

export function EndingModal({ state }: EndingModalProps) {
  const endingId = state.meta.activeEndingId;
  const ending = endingId ? WORLD_INDEX.endingsById[endingId] : null;
  if (!ending) return null;

  const namedNpcs = WORLD_BUNDLE.npcs.filter((n) => n.id !== 'fruehere');
  const trustedFriends = namedNpcs.filter((n) => (state.meta.npcTrust[n.id] ?? 0) >= 3);

  const selectedPassengers =
    state.meta.cutterPassengers.length > 0
      ? state.meta.cutterPassengers
      : [...namedNpcs]
          .sort((a, b) => (state.meta.npcTrust[b.id] ?? 0) - (state.meta.npcTrust[a.id] ?? 0))
          .slice(0, 12)
          .map((n) => n.id);
  const aboardNames = selectedPassengers
    .map((id) => WORLD_INDEX.npcsById[id]?.name ?? id)
    .slice(0, 12);
  const leftBehindNames = namedNpcs
    .filter((n) => !selectedPassengers.includes(n.id))
    .map((n) => n.name);

  const neunzehnVariant = state.run.flags.includes('flag_neunzehn_opfer')
    ? 'Epilog-Variante · Opfer: Erst Lenores sanfte Bitte bricht Anselm Vespers Starre. Als er die Splitterfeder löst, kehrt dein ganzes Gedächtnis zurück – die Freundschaft am Tag Null, das letzte Werkbank-Lied und die Wahrheit über ihren Abschied.'
    : state.run.flags.includes('flag_neunzehn_abrechnung')
      ? 'Epilog-Variante · Abrechnung: Meridian atmet weiter in den Abend. Wachtmeister Grau nimmt Anselm Vesper auf Grund der gesicherten Akten in Gewahrsam – Gerechtigkeit ohne Hass, während alle deine Erinnerungen zurückkehren.'
      : 'Epilog-Variante · Vergebung: Meridian schlägt 18:01 Uhr. Am nächsten Tag steht ihr gemeinsam am leeren Geländer des Pendelturms; der Schmerz über Lenore bleibt, doch zum ersten Mal trägt ihr ihn zu zweit in eine echte Zukunft.';

  const conscience = state.meta.conscienceChoices;
  const conscienceLines: Array<{ label: string; text: string }> = [];

  if (conscience.prolog_p2 === 'truth') {
    conscienceLines.push({
      label: 'Jahr 211 · Haltung',
      text: 'Du hast Anselm Vesper schon in der Kielkammer offen gewarnt – lieber Wahrheit unter Trümmern als Schweigen.',
    });
  } else if (conscience.prolog_p2 === 'caution') {
    conscienceLines.push({
      label: 'Jahr 211 · Haltung',
      text: 'Du wolltest zuerst die Belastung des Siebten Glieds prüfen, ehe ein schnelles Wort fiel.',
    });
  } else if (conscience.prolog_p2 === 'silence') {
    conscienceLines.push({
      label: 'Jahr 211 · Haltung',
      text: 'Du hast in der Kielkammer geschwiegen, um Anselm Vesper im entscheidenden Augenblick nicht abzulenken.',
    });
  }

  if (conscience.qm05_fenn === 'beistand') {
    conscienceLines.push({
      label: 'Apotheke · Doktor Fenn',
      text: 'Zwischen Salz und Schläfenschmerz hast du dir für den alten Apotheker kostbare Minuten genommen.',
    });
  } else if (conscience.qm05_fenn === 'eilig') {
    conscienceLines.push({
      label: 'Apotheke · Doktor Fenn',
      text: 'Die Uhr trieb dich vorwärts – Doktor Fenn blieb mit seinen zitternden Händen hinter der Theke allein.',
    });
  }

  if (conscience.qm03_seraphine === 'geschont') {
    conscienceLines.push({
      label: 'Glashalle · Gräfin Seraphine',
      text: 'Du hast die Gräfin nicht öffentlich bloßgestellt und damit still den Weg für das Siebte Glied geebnet.',
    });
  } else if (conscience.qm03_seraphine === 'erpresst') {
    conscienceLines.push({
      label: 'Glashalle · Gräfin Seraphine',
      text: 'Mit ihren Krediten hast du Gräfin Seraphine zum Gegensiegel gezwungen – Recht auf Kosten des Stolzes.',
    });
  }

  if (conscience.qm01_kutter) {
    conscienceLines.push({
      label: 'Nebeldock · Zwölf Bänke',
      text: `Auf der Kutterliste der „Weißen Witwe“ hast du dich der Wahl über ${conscience.qm01_kutter} Plätze gestellt.`,
    });
  }

  if (conscience.qm02_pell === 'verziehen') {
    conscienceLines.push({
      label: 'Pfandhaus · Mordecai Pell',
      text: 'Du verlangtest, dass die verpfändeten Erinnerungen still zu ihren Eigentümern in die Gassen zurückkehren.',
    });
  } else if (conscience.qm02_pell === 'entlarvt') {
    conscienceLines.push({
      label: 'Pfandhaus · Mordecai Pell',
      text: 'Du hast Pells Handel mit gestohlenen Minuten und falschen Etiketten ohne Schonung beim Namen genannt.',
    });
  }

  if (conscience.qm04_fenwick === 'verziehen') {
    conscienceLines.push({
      label: 'Observatorium · Fenwick Aldous',
      text: 'Güte brach Fenwicks Furcht – mit ruhiger Hand reichte er dir den Schlüssel zum Nebenarchiv.',
    });
  } else if (conscience.qm04_fenwick === 'streng') {
    conscienceLines.push({
      label: 'Observatorium · Fenwick Aldous',
      text: 'Mit Strenge fordertest du den Archivschlüssel ein, doch zwischen euch blieb kühles Misstrauen.',
    });
  }

  if (conscience.qm06_vesper === 'vergebung') {
    conscienceLines.push({
      label: 'Herzkammer · Anselm Vesper',
      text: 'Am Ende siegte Vergebung über Bitterkeit – ihr tragt Lenores Abschied gemeinsam in die siebte Stunde.',
    });
  } else if (conscience.qm06_vesper === 'abrechnung') {
    conscienceLines.push({
      label: 'Herzkammer · Anselm Vesper',
      text: 'Die Stadt lebt weiter, und Anselm Vesper verantwortet vor Wachtmeister Grau jede verschwiegene Akte.',
    });
  } else if (conscience.qm06_vesper === 'opfer') {
    conscienceLines.push({
      label: 'Herzkammer · Lenores Bitte',
      text: 'Lenores eigenes Wort löste Vespers Starre, bis jedes vergessene Stück deines Lebens zurückkehrte.',
    });
  }

  if (state.run.flags.includes('flag_qg03_bonus_archiv')) {
    conscienceLines.push({
      label: 'Nebenarchiv · Zwölf Kreide-Uhren',
      text: 'Alle zwölf Zeichen der Früheren wurden gesammelt – das Gedächtnis des Steins blieb stärker als der Nebel.',
    });
  }

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ending-title"
    >
      <div class="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#10131b] p-8 shadow-2xl">
        <p class="text-xs tracking-[0.18em] text-[#d4a84f] uppercase">{ending.code}</p>
        <h2
          id="ending-title"
          class="font-display mt-2 text-3xl font-bold text-[#f4ede0] md:text-4xl"
        >
          {ending.title}
        </h2>
        <p class="mt-1 text-sm text-[#b5ad9c]">{ending.subtitle}</p>

        <div class="mt-6 space-y-4 text-base leading-relaxed text-[#ece6d8]">
          {ending.epilogueParagraphs.map((para, idx) => (
            <p key={idx}>{renderTemplateText(para, state.meta.player)}</p>
          ))}

          {ending.id === 'ende_letzter_schlag' && (
            <div class="rounded-lg border border-[var(--border-subtle)] bg-[#151924] p-4 text-sm text-[#ddd5c5]">
              <strong class="text-[#d4a84f]">Gefährtinnen und Gefährten der letzten Stunde:</strong>{' '}
              {trustedFriends.length > 0
                ? trustedFriends.map((n) => n.name).join(', ')
                : 'Nur das leise Picken von Tick an deiner Werkbank.'}
            </div>
          )}

          {ending.id === 'ende_ueberfahrt' && (
            <div class="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[#151924] p-4 text-sm text-[#ddd5c5]">
              <div>
                <strong class="text-[#9ad0c2]">
                  An Bord der „Weißen Witwe“ ({aboardNames.length}/12):
                </strong>{' '}
                {aboardNames.join(', ')}
              </div>
              <div>
                <strong class="text-[#e38664]">Zurückgeblieben am Kai:</strong>{' '}
                {leftBehindNames.join(', ')}
              </div>
            </div>
          )}

          {ending.id === 'ende_neunzehn_uhr' && (
            <div class="rounded-lg border border-[var(--border-brass)] bg-[#171c28] p-4 text-sm leading-relaxed text-[#f1e7d2]">
              {neunzehnVariant}
            </div>
          )}

          {conscienceLines.length > 0 && (
            <div class="rounded-lg border border-[var(--border-subtle)] bg-[#141822] p-4 text-sm">
              <h3 class="text-xs font-semibold tracking-[0.14em] text-[#d4a84f] uppercase">
                Spuren deines Gewissens
              </h3>
              <ul class="mt-2.5 space-y-2 text-[#dfd7c7]">
                {conscienceLines.map((entry) => (
                  <li key={entry.label}>
                    <span class="font-semibold text-[#f3ead9]">{entry.label}:</span> {entry.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div class="mt-6 rounded-lg border border-[var(--border-subtle)] bg-[#141823] p-4 text-xs text-[#b5ad9c]">
          Entdeckte Enden: {state.meta.unlockedEndings.length} von {WORLD_BUNDLE.endings.length} ·
          Erreicht in Schleife {state.meta.loopCount}
        </div>

        <div class="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => gameStore.continueAfterEnding()}
            class="min-h-[44px] rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] hover:bg-[#e5ba62]"
          >
            Neue Schleife starten (Wissen behalten)
          </button>
        </div>
      </div>
    </div>
  );
}
