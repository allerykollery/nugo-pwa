import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'away'
  | 'visits'
  | 'schedule'
  | 'settings'
  | 'close'
  | 'download'
  | 'back'
  | 'registeredMail'
  | 'delivery'
  | 'food'
  | 'guest'
  | 'inspection'
  | 'question'
  | 'alert';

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
      {name === 'away' ? (
        <>
          <Circle {...stroke} cx="13" cy="5" r="2" />
          <Path {...stroke} d="m10 21 1.3-6.2-2.8-2.5 2.1-4.1 3.1 2.3 3.3.5M13 13.5l3 2.4 2 4.1M6 21l2-5" />
        </>
      ) : null}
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
      {name === 'registeredMail' ? (
        <>
          <Path {...stroke} d="M5 9h14v11H5zM8 9V5h7l2 2v2" />
          <Path {...stroke} d="m5 11 7 5 7-5" />
        </>
      ) : null}
      {name === 'delivery' ? (
        <>
          <Path {...stroke} d="m4.5 8 7.5-4 7.5 4v8L12 20l-7.5-4zM4.5 8l7.5 4 7.5-4M12 12v8" />
          <Path {...stroke} d="m8.5 6 7.5 4" />
        </>
      ) : null}
      {name === 'food' ? (
        <>
          <Path {...stroke} d="M4 11h16M6 11a6 6 0 0 1 12 0M12 5V3M5 20h14" />
          <Path {...stroke} d="M5 11v3h14v-3" />
        </>
      ) : null}
      {name === 'guest' ? (
        <>
          <Circle {...stroke} cx="12" cy="8" r="3" />
          <Path {...stroke} d="M5.5 20a6.5 6.5 0 0 1 13 0" />
        </>
      ) : null}
      {name === 'inspection' ? (
        <>
          <Path {...stroke} d="m14.5 6.5 3-3a4 4 0 0 1-5 5L6 15l-2 5 5-2 6.5-6.5a4 4 0 0 1 5-5l-3 3z" />
        </>
      ) : null}
      {name === 'question' ? (
        <>
          <Circle {...stroke} cx="12" cy="12" r="9" />
          <Path {...stroke} d="M9.7 9a2.4 2.4 0 1 1 3 2.3c-.7.3-.7.9-.7 1.7M12 16.5v.1" />
        </>
      ) : null}
      {name === 'alert' ? (
        <>
          <Path {...stroke} d="m12 4 9 16H3z" />
          <Path {...stroke} d="M12 9v5M12 17.5v.1" />
        </>
      ) : null}
    </Svg>
  );
}
