interface TypeStyle {
  color: string;
  bg: string;
  border: string;
  solid: string;
}

const TYPE_COLORS: Record<string, string> = {
  Normal: '#a8b3c2',
  Fire: '#ff8a4c',
  Water: '#4cc3ff',
  Electric: '#f7d046',
  Grass: '#5cdb84',
  Ice: '#6fe3e1',
  Fighting: '#ff6b6b',
  Poison: '#c084fc',
  Ground: '#e0b070',
  Flying: '#9db6ff',
  Psychic: '#ff7bca',
  Bug: '#b6e94f',
  Rock: '#d8c08a',
  Ghost: '#a78bfa',
  Dragon: '#8b9dff',
  Dark: '#9fadc0',
  Steel: '#9fb4c8',
  Fairy: '#f9a8d4',
  Stellar: '#f0abfc',
  '???': '#a8b3c2',
};

export function typeStyle(type: string): TypeStyle {
  const solid = TYPE_COLORS[type] ?? TYPE_COLORS['???'];
  return {
    color: solid,
    bg: `${solid}1f`,
    border: `${solid}45`,
    solid,
  };
}
