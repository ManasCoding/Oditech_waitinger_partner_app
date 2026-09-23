import React from 'react';
import { View } from 'react-native';
import Svg, { Polyline, Path, Text as SvgText, Line, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Colors } from '../../theme/colors';

interface DataPoint { label: string; value: number; }
interface Props {
  data: DataPoint[];
  width?: number;
  height?: number;
  color?: string;
  showArea?: boolean;
}

export const LineChart: React.FC<Props> = ({ data, width = 300, height = 150, color = Colors.primary, showArea = true }) => {
  if (data.length === 0) return null;
  const max = Math.max(...data.map(d => d.value), 10);
  const min = 0;
  
  const paddingX = 20;
  const paddingY = 20;
  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;
  
  const getX = (i: number) => paddingX + (i * chartW) / (data.length - 1 || 1);
  const getY = (val: number) => paddingY + chartH - ((val - min) / (max - min)) * chartH;
  
  const points = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');
  const areaPath = `M ${getX(0)},${paddingY + chartH} L ${points} L ${getX(data.length - 1)},${paddingY + chartH} Z`;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.2" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Line x1={paddingX} y1={paddingY + chartH} x2={width - paddingX} y2={paddingY + chartH} stroke={Colors.border} strokeWidth="1" />
        {showArea && <Path d={areaPath} fill="url(#grad)" />}
        <Polyline points={points} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => {
          if (i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 5) === 0) {
            return (
              <SvgText key={i} x={getX(i)} y={height - 2} fontSize="10" fill={Colors.textLight} textAnchor="middle">
                {d.label}
              </SvgText>
            );
          }
          return null;
        })}
      </Svg>
    </View>
  );
};
