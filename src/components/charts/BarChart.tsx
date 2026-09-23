import React from 'react';
import { View } from 'react-native';
import Svg, { Rect, Text as SvgText, Line } from 'react-native-svg';
import { Colors } from '../../theme/colors';

interface DataPoint { label: string; value: number; color?: string; }
interface Props {
  data: DataPoint[];
  width?: number;
  height?: number;
  barColor?: string;
}

export const BarChart: React.FC<Props> = ({ data, width = 300, height = 150, barColor = Colors.primary }) => {
  if (data.length === 0) return null;
  const max = Math.max(...data.map(d => d.value), 10);
  const min = 0;
  
  const paddingX = 20;
  const paddingY = 20;
  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;
  
  const barWidth = Math.min(chartW / data.length * 0.6, 40);
  const spacing = (chartW - (barWidth * data.length)) / (data.length + 1);

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Line x1={paddingX} y1={paddingY + chartH} x2={width - paddingX} y2={paddingY + chartH} stroke={Colors.border} strokeWidth="1" />
        {data.map((d, i) => {
          const x = paddingX + spacing + (i * (barWidth + spacing));
          const h = ((d.value - min) / (max - min)) * chartH;
          const y = paddingY + chartH - h;
          return (
            <React.Fragment key={i}>
              <Rect x={x} y={y} width={barWidth} height={h} fill={d.color || barColor} rx={barWidth / 4} />
              <SvgText x={x + barWidth / 2} y={height - 2} fontSize="10" fill={Colors.textLight} textAnchor="middle">
                {d.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
};
