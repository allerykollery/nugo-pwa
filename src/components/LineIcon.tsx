import Svg, { Circle, Path } from 'react-native-svg';

type IconName = 'home' | 'visits' | 'schedule' | 'settings' | 'close' | 'download' | 'back';

export function LineIcon({
  name,
  color,
  size = 22,
}: {
  name: IconName;
  color: string;
  size?: number;
}) {
  const stroke = {
    stroke: color,
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none' as const,
  };

  return (
    <Svg fill="none" height={size} style={{ pointerEvents: 'none' }} viewBox="0 0 24 24" width={size}>
      {name === 'home' ? <Path {...stroke} d="M4 10.7 12 4l8 6.7V20a1 1 0 0 1-1 1h-5.1v-6.2H10.1V21H5a1 1 0 0 1-1-1z" /> : null}
      {name === 'visits' ? (
        <>
          <Path {...stroke} d="M9 7h10M9 12h10M9 17h10" />
          <Circle {...stroke} cx="5.5" cy="7" r="0.8" />
          <Circle {...stroke} cx="5.5" cy="12" r="0.8" />
          <Circle {...stroke} cx="5.5" cy="17" r="0.8" />
        </>
      ) : null}
      {name === 'schedule' ? (
        <>
          <Path {...stroke} d="M6 4v3M18 4v3M5 8h14" />
          <Path {...stroke} d="M6 6h12a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" />
        </>
      ) : null}
      {name === 'settings' ? (
        <>
          <Path {...stroke} d="M4 8h16M4 16h16" />
          <Circle {...stroke} cx="9" cy="8" r="2.1" />
          <Circle {...stroke} cx="15" cy="16" r="2.1" />
        </>
      ) : null}
      {name === 'close' ? <Path {...stroke} d="M6 6l12 12M18 6 6 18" /> : null}
      {name === 'back' ? <Path {...stroke} d="M15 5 8 12l7 7" /> : null}
      {name === 'download' ? (
        <>
          <Path {...stroke} d="M12 4v11" />
          <Path {...stroke} d="M8 11l4 4 4-4" />
          <Path {...stroke} d="M5 19h14" />
        </>
      ) : null}
    </Svg>
  );
}
