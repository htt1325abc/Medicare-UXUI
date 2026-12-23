import React from 'react'
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

// A small riverside hospital. The same drawing sits at the waterline on both layouts.
export function ClinicScene({ height }: { height: number }) {
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 480 212"
      preserveAspectRatio="xMidYMax slice"
      accessible={false}
    >
      <Defs>
        <LinearGradient id="hills" x1="0" x2="0" y1="0" y2="1">
          <Stop offset="0" stopColor="#9EDDD1" />
          <Stop offset="1" stopColor="#6BBEBA" />
        </LinearGradient>
        <LinearGradient id="river" x1="0" x2="1" y1="0" y2="0">
          <Stop offset="0" stopColor="#72C9CA" />
          <Stop offset="1" stopColor="#37A3AF" />
        </LinearGradient>
      </Defs>
      <Circle cx={392} cy={89} r={62} fill="#FFDE98" />
      <Path
        d="M164 81h68c0-6-6-12-15-11-6-21-33-18-36 1-10-2-15 4-17 10M391 68h64q-4-11-16-10c-6-16-26-15-29 0q-14-2-19 10"
        fill="#FFF"
        opacity={0.8}
      />
      <Path
        d="M226 40q6-1 10 5 3-6 11-6m-42 15q5-1 8 4 3-6 9-6"
        fill="none"
        stroke="#388B91"
        strokeWidth={2.3}
        strokeLinecap="round"
      />
      <Path
        d="M0 141 Q35 102 60 121 T118 119 Q136 102 149 111 T184 116 Q225 76 244 99 T311 104 L480 80V182H0Z"
        fill="#B9E6D9"
      />
      <Path
        d="M0 139 Q25 123 60 144T143 138Q199 99 226 129T299 115Q338 90 388 118T469 96L480 91V182H0Z"
        fill="url(#hills)"
      />
      <G fill="#5FAAAA" opacity={0.75}>
        {[40, 35, 21, 48, 30, 57, 19, 27, 36, 58, 74, 47, 22, 42, 30, 18, 47, 24, 42, 60, 30, 48, 21].map(
          (v, i) => (
            <Rect key={i} x={i * 22} y={174 - v} width={19} height={v} rx={2} />
          ),
        )}
      </G>
      <Path d="M0 169H480V212H0Z" fill="url(#river)" />
      <Path d="M0 168Q118 68 227 168" fill="none" stroke="#F7B665" strokeWidth={6} />
      <Path d="M0 168Q118 96 227 168" fill="none" stroke="#FFE6A5" strokeWidth={3} />
      {Array.from({ length: 10 }, (_, i) => (
        <Path
          key={i}
          d={'M' + (14 + i * 22) + ' 163v-' + (44 - Math.pow(i - 4.5, 2) * 1.85)}
          stroke="#FFF0BD"
          strokeWidth={2}
        />
      ))}
      <Path d="M44 164v18m126-18v18" stroke="#277783" strokeWidth={10} />
      <Path d="M0 164h239" stroke="#1E6F7C" strokeWidth={7} />
      <Path d="M0 161h239" stroke="#FFECB3" strokeWidth={3} />
      <Path d="M207 151h273v36H179q-8-19 28-36" fill="#217E80" />
      <Path d="M242 166V96l38-10h111l34 14v68" fill="#75C3C0" />
      <Path d="M245 166V92H389V166Z" fill="#FFFEF6" />
      <Path d="M277 164V50L346 38L377 50V168Z" fill="#96D3CE" />
      <Path d="M277 164V50L346 38V164Z" fill="#F9FFFB" />
      <Path
        d="M271 52L346 38L381 51M239 93h34m104 0h18l32 10"
        fill="none"
        stroke="#116577"
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <Path d="M310 57V83M297 70H323" stroke="#009785" strokeWidth={9} />
      {[0, 1, 2].map((j) => (
        <G key={j}>
          {[0, 1, 2, 3].map((i) => (
            <Rect
              key={i}
              x={284 + i * 15}
              y={92 + j * 15}
              width={11}
              height={10}
              rx={1}
              fill={i === j ? '#479EAC' : '#196777'}
            />
          ))}
          {[251, 263, 355, 366, 380, 398, 411].map((x) => (
            <Rect
              key={x}
              x={x}
              y={102 + j * 14}
              width={8}
              height={9}
              fill={x < 346 ? '#30889B' : '#2B798A'}
            />
          ))}
        </G>
      ))}
      <Path d="M257 166H387V141H257Z" fill="#E8FAEF" />
      <Path d="M280 164V143H347V164" fill="#155666" />
      <Path d="M300 164V143H325V164" fill="#67B8BE" />
      <Path d="M312 164V143" stroke="#E8FAEF" strokeWidth={2} />
      <Path d="M270 137H357L367 143H260Z" fill="#138A85" />
      <Path d="M182 166H480V179H170Z" fill="#AEDEBA" />
      <Path d="M273 179L294 164H331L353 179" fill="#FFF7DC" />
      {[
        [216, 128, 15],
        [239, 145, 10],
        [393, 140, 12],
        [427, 124, 18],
        [457, 144, 10],
      ].map(([x, y, r], i) => (
        <G key={x}>
          <Rect
            x={x - r}
            y={y - r}
            rx={r}
            width={2 * r}
            height={2.4 * r}
            fill={i % 2 ? '#339B78' : '#007666'}
          />
          <Path
            d={'M' + x + ' 169V' + y + 'm0 12l-6-6'}
            stroke="#114D5B"
            strokeWidth={3}
            strokeLinecap="round"
          />
        </G>
      ))}
      <Path d="M174 179H480" stroke="#185D6B" strokeWidth={5} />
      <Path
        d="M2 195h40m14-13h72m-35 8h78m-43 10h69m84-12h94m-84 8h36m56 3h49m-204 5h29"
        stroke="#D5F7EF"
        strokeWidth={3}
        opacity={0.65}
        strokeLinecap="round"
      />
    </Svg>
  )
}
