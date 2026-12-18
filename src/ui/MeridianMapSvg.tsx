import { useMemo } from 'preact/hooks';
import { evaluateCondition } from '../core/conditions';
import { deriveQuestState } from '../core/quests';
import { WorldLayoutSchema } from '../core/schemas';
import { WORLD_INDEX } from '../core/store';
import type { GameState } from '../core/types';
import { QUEST_BUNDLE } from '../data/quests';
import { WORLD_BUNDLE } from '../data/world';
import rawLayout from '../data/world/layout.json';
import { getNpcsAtLocation } from '../systems/scheduleEngine';

export const CITY_LAYOUT = WorldLayoutSchema.parse(rawLayout);

export interface PlayerMapPose {
  x: number;
  z: number;
  playerYaw: number;
  cameraYaw: number;
}

interface MeridianMapSvgProps {
  state: GameState;
  playerPose?: PlayerMapPose | null;
  compact?: boolean;
  interactive?: boolean;
  onSelectLocation?: (
    locationId: string,
    unlocked: boolean,
    isHere: boolean,
    label: string,
  ) => void;
}

function describeSectorPath(
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
): string {
  const s = (startDeg * Math.PI) / 180;
  const e = (endDeg * Math.PI) / 180;
  const ox0 = Math.cos(s) * outerR;
  const oy0 = Math.sin(s) * outerR;
  const ox1 = Math.cos(e) * outerR;
  const oy1 = Math.sin(e) * outerR;
  const ix1 = Math.cos(e) * innerR;
  const iy1 = Math.sin(e) * innerR;
  const ix0 = Math.cos(s) * innerR;
  const iy0 = Math.sin(s) * innerR;
  return [
    `M ${ox0.toFixed(1)} ${oy0.toFixed(1)}`,
    `A ${outerR} ${outerR} 0 0 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)}`,
    `L ${ix1.toFixed(1)} ${iy1.toFixed(1)}`,
    `A ${innerR} ${innerR} 0 0 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function getSectorCenter(sector: string, startDeg?: number, endDeg?: number): [number, number] {
  if (sector === 'CENTER' || startDeg === undefined || endDeg === undefined) {
    return [0, 0];
  }
  const midRad = (((startDeg + endDeg) / 2) * Math.PI) / 180;
  const r = 118;
  return [Math.cos(midRad) * r, Math.sin(midRad) * r];
}

function PadlockEmblem({
  x,
  y,
  scale = 1,
  label,
}: {
  x: number;
  y: number;
  scale?: number;
  label?: string;
}) {
  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})`}
      pointer-events="none"
    >
      <circle
        cx="0"
        cy="0"
        r="17"
        fill="#12161e"
        fill-opacity="0.92"
        stroke="#7d8596"
        stroke-width="1.8"
      />
      {/* Shackle */}
      <path
        d="M -4.5 -1.5 V -5.5 A 4.5 4.5 0 0 1 4.5 -5.5 V -1.5"
        fill="none"
        stroke="#c8cfd9"
        stroke-width="2.1"
        stroke-linecap="round"
      />
      {/* Lock body */}
      <rect
        x="-6.8"
        y="-1.5"
        width="13.6"
        height="10.2"
        rx="2.2"
        fill="#9ca4b3"
        stroke="#12161e"
        stroke-width="0.9"
      />
      <circle cx="0" cy="3.2" r="1.4" fill="#12161e" />
      <rect x="-0.7" y="3.5" width="1.4" height="3" rx="0.5" fill="#12161e" />
      {label && (
        <text
          x="0"
          y="29"
          text-anchor="middle"
          fill="#98a0b0"
          font-size="9"
          font-weight="600"
          letter-spacing="0.04em"
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function MeridianMapSvg({
  state,
  playerPose,
  compact = false,
  interactive = false,
  onSelectLocation,
}: MeridianMapSvgProps) {
  const { districtUnlockMap, zonePins } = useMemo(() => {
    const unlockMap: Record<string, boolean> = {};
    const pins: Array<{
      locationId: string;
      districtId: string;
      name: string;
      x: number;
      y: number;
      accent: string;
      districtUnlocked: boolean;
      unlocked: boolean;
      isHere: boolean;
      npcCount: number;
      timeChip?: string;
    }> = [];

    const timeChipByLoc = new Map<string, string>();
    if (!compact && state.meta.guidanceMode !== 'explorer' && state.settings.showWorldMarkers) {
      const derived = deriveQuestState(state, QUEST_BUNDLE, WORLD_INDEX.factsById);
      for (const dq of derived) {
        if ((dq.status === 'open' || dq.status === 'faded') && dq.quest.locationId && dq.quest.timeWindow) {
          if (!timeChipByLoc.has(dq.quest.locationId)) {
            timeChipByLoc.set(dq.quest.locationId, dq.quest.timeWindow[0]);
          }
        }
      }
      if (state.meta.observedSchedules['brun']?.length || state.meta.guidanceMode === 'guided') {
        if (!timeChipByLoc.has('zahnradplatz')) timeChipByLoc.set('zahnradplatz', '09:40');
      }
      if (state.meta.observedSchedules['seraphine']?.length || state.meta.knownFacts['F033']) {
        if (!timeChipByLoc.has('salon_vermilion')) timeChipByLoc.set('salon_vermilion', '14:20');
      }
      if (state.meta.knownFacts['F050'] || state.meta.observedSchedules['mags']?.length) {
        if (!timeChipByLoc.has('nebeldock')) timeChipByLoc.set('nebeldock', '17:30');
      }
    }

    for (const district of CITY_LAYOUT.districts) {
      const districtData = WORLD_INDEX.districtsById[district.districtId];
      const districtOk = districtData
        ? evaluateCondition(districtData.unlockCondition, state)
        : true;
      unlockMap[district.districtId] = districtOk;

      for (const z of district.zones) {
        const loc = WORLD_INDEX.locationsById[z.locationId];
        if (!loc) continue;
        const unlocked = districtOk && evaluateCondition(loc.unlockCondition, state);
        const isHere = state.run.currentLocationId === loc.id;
        const px = loc.id === 'herz_chronarch' ? 0 : z.center[0];
        const py = loc.id === 'herz_chronarch' ? -20 : z.center[1];
        pins.push({
          locationId: loc.id,
          districtId: district.districtId,
          name: loc.name,
          x: px,
          y: py,
          accent: district.accentColor,
          districtUnlocked: districtOk,
          unlocked,
          isHere,
          npcCount: getNpcsAtLocation(WORLD_BUNDLE.npcs, loc.id, state).length,
          timeChip: unlocked ? timeChipByLoc.get(loc.id) : undefined,
        });
      }
    }

    return { districtUnlockMap: unlockMap, zonePins: pins };
  }, [state, compact]);

  const uhrwerkUnlocked = Boolean(districtUnlockMap['uhrwerk']);
  const currentPin = zonePins.find((p) => p.isHere);
  const markerX = playerPose ? playerPose.x : (currentPin?.x ?? -65);
  const markerY = playerPose ? playerPose.z : (currentPin?.y ?? 74);
  const playerArrowDeg = playerPose ? 180 - (playerPose.playerYaw * 180) / Math.PI : 0;
  const viewConeDeg = playerPose ? (-playerPose.cameraYaw * 180) / Math.PI : 0;

  return (
    <svg
      viewBox={compact ? '-216 -216 432 432' : '-238 -238 476 476'}
      class="h-auto w-full select-none"
      aria-label={compact ? 'Minimap von Meridian' : 'Schematischer Rundplan von Meridian'}
    >
      {/* Outer sea/mist horizon ring */}
      <circle
        cx="0"
        cy="0"
        r="210"
        fill="#0b0e14"
        stroke="#2c3344"
        stroke-width={compact ? '2' : '1.5'}
        stroke-dasharray="4 4"
      />

      {/* 4 Outer Sector Quadrants */}
      {CITY_LAYOUT.districts
        .filter(
          (d) =>
            d.sector !== 'CENTER' && d.startAngleDeg !== undefined && d.endAngleDeg !== undefined,
        )
        .map((d) => {
          const isUnlocked = Boolean(districtUnlockMap[d.districtId]);
          const [cx, cy] = getSectorCenter(d.sector, d.startAngleDeg, d.endAngleDeg);
          const shortLabel = d.name.replace('Die ', '').replace('Das ', '');

          return (
            <g key={d.districtId}>
              <path
                d={describeSectorPath(
                  d.innerRadius,
                  d.outerRadius,
                  d.startAngleDeg!,
                  d.endAngleDeg!,
                )}
                fill={isUnlocked ? d.schematicColor : '#252a33'}
                fill-opacity={isUnlocked ? '0.26' : '0.72'}
                stroke={isUnlocked ? d.accentColor : '#525968'}
                stroke-width={compact ? '2.2' : '2'}
                stroke-dasharray={isUnlocked ? undefined : '5 3'}
              />

              {/* Subtle diagonal lock-hatch lines for unknown districts */}
              {!isUnlocked && (
                <path
                  d={describeSectorPath(
                    d.innerRadius + 8,
                    d.outerRadius - 8,
                    d.startAngleDeg! + 3,
                    d.endAngleDeg! - 3,
                  )}
                  fill="none"
                  stroke="#3b414d"
                  stroke-width="1"
                  stroke-dasharray="2 6"
                  opacity="0.7"
                />
              )}

              {/* Building footprints */}
              {d.buildings.map((b) => (
                <rect
                  key={b.id}
                  x={b.x - b.width / 2}
                  y={b.z - b.depth / 2}
                  width={b.width}
                  height={b.depth}
                  rx="2"
                  fill={isUnlocked ? d.schematicColor : '#3a404d'}
                  fill-opacity={isUnlocked ? '0.48' : '0.32'}
                  stroke="#0f1219"
                  stroke-width="1.1"
                />
              ))}

              {/* Piers */}
              {d.piers.map((p) => (
                <rect
                  key={p.id}
                  x={p.x - p.width / 2}
                  y={p.z - p.depth / 2}
                  width={p.width}
                  height={p.depth}
                  fill={isUnlocked ? '#d4a84f' : '#4a505d'}
                  fill-opacity={isUnlocked ? '0.62' : '0.32'}
                />
              ))}

              {/* Unlocked label or Locked Padlock */}
              {!isUnlocked ? (
                <PadlockEmblem
                  x={cx}
                  y={cy}
                  scale={compact ? 1.15 : 1.05}
                  label={compact ? undefined : shortLabel}
                />
              ) : (
                !compact && (
                  <text
                    x={cx}
                    y={cy + 34}
                    text-anchor="middle"
                    fill={d.accentColor}
                    font-size="9"
                    font-weight="700"
                    opacity="0.88"
                  >
                    {shortLabel}
                  </text>
                )
              )}
            </g>
          );
        })}

      {/* Z06 Marktplatz fountain ring (always unlocked in Zahnradgassen) */}
      <circle
        cx="-95"
        cy="85"
        r="14"
        fill="#d9b894"
        fill-opacity="0.25"
        stroke="#d4a84f"
        stroke-width="1.2"
      />

      {/* Kutter Weiße Witwe (dimmed if Tiefenkais is still locked) */}
      <polygon
        points="194,107 214,107 221,110 214,113 194,113"
        fill={districtUnlockMap['tiefenkais'] ? '#e8e2d5' : '#4f5563'}
        stroke={districtUnlockMap['tiefenkais'] ? '#d4a84f' : '#3a404c'}
        stroke-width="1"
      />

      {/* Central Pendelturm / Uhrwerk */}
      <circle
        cx="0"
        cy="0"
        r="45"
        fill={uhrwerkUnlocked ? '#b9964a' : '#262b35'}
        fill-opacity={uhrwerkUnlocked ? '0.35' : '0.88'}
        stroke={uhrwerkUnlocked ? '#D4A017' : '#525968'}
        stroke-width="2.2"
        stroke-dasharray={uhrwerkUnlocked ? undefined : '4 3'}
      />
      <circle
        cx="0"
        cy="0"
        r="30"
        fill={uhrwerkUnlocked ? '#1b1614' : '#1b1f27'}
        stroke={uhrwerkUnlocked ? '#D4A017' : '#4a505e'}
        stroke-width="1.5"
      />
      {!uhrwerkUnlocked && <PadlockEmblem x={0} y={0} scale={compact ? 0.95 : 0.88} />}

      {/* Perimeter Cable Car Lines */}
      {CITY_LAYOUT.cableCars.map((line) => {
        const x1 = line.fromStationPos[0];
        const y1 = line.fromStationPos[2];
        const x2 = line.toStationPos[0];
        const y2 = line.toStationPos[2];
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const bothKnown =
          Boolean(districtUnlockMap[line.fromDistrictId]) &&
          Boolean(districtUnlockMap[line.toDistrictId]);
        return (
          <g key={line.id}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={bothKnown ? '#d4a84f' : '#4c5261'}
              stroke-width={compact ? '1.4' : '1.6'}
              stroke-dasharray="5 4"
              opacity={bothKnown ? '0.85' : '0.35'}
            />
            {!compact && (
              <>
                <rect
                  x={mx - 23}
                  y={my - 9}
                  width="46"
                  height="18"
                  rx="4"
                  fill="#0d1017"
                  stroke={bothKnown ? '#d4a84f' : '#454b58'}
                  stroke-width="1"
                />
                <text
                  x={mx}
                  y={my + 3.5}
                  text-anchor="middle"
                  fill={bothKnown ? '#f4ede0' : '#7b8291'}
                  font-size="9.2"
                  font-weight="600"
                >
                  {line.travelMinutes} Min
                </text>
              </>
            )}
          </g>
        );
      })}

      {/* Compass Directions */}
      <text
        x="0"
        y={compact ? '-197' : '-217'}
        text-anchor="middle"
        fill="#d4a84f"
        font-size={compact ? '14' : '10.5'}
        font-weight="700"
      >
        {compact ? 'N' : 'N (−Z)'}
      </text>
      {!compact && (
        <>
          <text x="0" y="227" text-anchor="middle" fill="#a59d8d" font-size="10" font-weight="700">
            S (+Z)
          </text>
          <text x="-220" y="3" text-anchor="middle" fill="#a59d8d" font-size="10" font-weight="700">
            W
          </text>
          <text x="220" y="3" text-anchor="middle" fill="#a59d8d" font-size="10" font-weight="700">
            O
          </text>
        </>
      )}

      {/* Location Pins (only draw unlocked locations OR locked sub-locations inside an unlocked district) */}
      {zonePins.map((pin) => {
        if (!pin.districtUnlocked) {
          // Sector already displays a grayed fill + Padlock emblem
          return null;
        }
        const pinR = compact ? (pin.isHere ? 7 : 5) : pin.isHere ? 10 : 8;
        const canClick = interactive && !pin.isHere;

        return (
          <g
            key={pin.locationId}
            onClick={() => {
              if (interactive && onSelectLocation) {
                onSelectLocation(pin.locationId, pin.unlocked, pin.isHere, pin.name);
              }
            }}
            style={{ cursor: canClick ? 'pointer' : 'default' }}
          >
            <circle
              cx={pin.x}
              cy={pin.y}
              r={pinR}
              fill={pin.isHere ? '#f4ede0' : pin.unlocked ? pin.accent : '#2c313d'}
              stroke="#0b0d13"
              stroke-width="1.8"
            />
            {!pin.unlocked && !compact && (
              <g transform={`translate(${pin.x}, ${pin.y}) scale(0.45)`} pointer-events="none">
                <path
                  d="M -4 -1 V -5 A 4 4 0 0 1 4 -5 V -1"
                  fill="none"
                  stroke="#cfd6e3"
                  stroke-width="2.2"
                />
                <rect x="-6" y="-1" width="12" height="9" rx="2" fill="#9ca4b3" />
              </g>
            )}
            {pin.timeChip && !compact && (
              <g transform={`translate(${pin.x + 12}, ${pin.y - 11})`} pointer-events="none">
                <rect
                  x="-15"
                  y="-7"
                  width="30"
                  height="13"
                  rx="4"
                  fill="#0d1017"
                  stroke="#d4a84f"
                  stroke-width="0.9"
                />
                <text
                  x="0"
                  y="2.5"
                  text-anchor="middle"
                  fill="#f2d388"
                  font-size="7.5"
                  font-weight="700"
                >
                  {pin.timeChip}
                </text>
              </g>
            )}
            <title>
              {`${pin.name}${pin.isHere ? ' (Hier)' : pin.unlocked ? '' : ' (Gesperrt)'}`}
            </title>
          </g>
        );
      })}

      {/* Live Player Position & Heading Marker */}
      <g
        transform={`translate(${markerX.toFixed(1)}, ${markerY.toFixed(1)})`}
        pointer-events="none"
      >
        {playerPose && (
          <path
            d="M 0 0 L -14 -26 A 30 30 0 0 1 14 -26 Z"
            fill="#f4ede0"
            fill-opacity="0.16"
            transform={`rotate(${viewConeDeg.toFixed(1)})`}
          />
        )}
        <circle
          cx="0"
          cy="0"
          r={compact ? '12' : '11'}
          fill="none"
          stroke="#f4ede0"
          stroke-width="1.4"
          opacity="0.7"
        />
        <polygon
          points={compact ? '0,-9 6.5,6 0,3 -6.5,6' : '0,-8.5 6,5.5 0,2.5 -6,5.5'}
          fill="#f4ede0"
          stroke="#0d1017"
          stroke-width="1.5"
          transform={`rotate(${playerArrowDeg.toFixed(1)})`}
        />
      </g>
    </svg>
  );
}
