import type { PlayerIdentity } from './types';

export function getPlayerTitle(gender: PlayerIdentity['gender']): string {
  switch (gender) {
    case 'female':
      return 'Obere Uhrmeisterin';
    case 'male':
      return 'Oberer Uhrmeister';
    case 'nonbinary':
      return 'Oberes Uhrmacherwesen';
  }
}

export function renderTemplateText(text: string, player: PlayerIdentity): string {
  const title = getPlayerTitle(player.gender);
  const firstName = player.name.trim() || 'Elena';
  const fullName = firstName.toLowerCase().includes('marren') ? firstName : `${firstName} Marren`;
  const tokens: Record<string, string> = {
    name: firstName,
    fullname: fullName,
    titel: title,
    sie_er: player.gender === 'female' ? 'sie' : player.gender === 'male' ? 'er' : 'es',
    ihr_sein: player.gender === 'female' ? 'ihr' : 'sein',
    ihre_seine: player.gender === 'female' ? 'ihre' : 'seine',
    ihm_ihr: player.gender === 'female' ? 'ihr' : 'ihm',
    alte_r: player.gender === 'female' ? 'alte' : player.gender === 'male' ? 'alter' : 'altes',
    liebe_r: player.gender === 'female' ? 'liebe' : player.gender === 'male' ? 'lieber' : 'liebes',
  };

  return text.replace(/\{([a-z_]+)\}/g, (match, key: string) => tokens[key] ?? match);
}
