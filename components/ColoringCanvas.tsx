import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
} from 'react-native';
import Svg, { Path, Polygon, Circle, Rect, Ellipse } from 'react-native-svg';
import { XMLParser } from 'fast-xml-parser';

type PaletteItem = {
  number: number;
  hex: string;
  name: string;
};

type ColoringCanvasProps = {
  svgUrl: string;
  palette: PaletteItem[];
  mode: 'number' | 'free';
  onComplete: () => void;
};

type SvgShape = {
  id: string;
  tag: string;
  attrs: Record<string, string>;
  targetNumber?: number;
};

export default function ColoringCanvas({
  svgUrl,
  palette,
  mode,
  onComplete,
}: ColoringCanvasProps) {
  const [loading, setLoading] = useState(true);
  const [viewBox, setViewBox] = useState('0 0 400 400');
  const [shapes, setShapes] = useState<SvgShape[]>([]);
  const [fills, setFills] = useState<Record<string, string>>({});
  const [selectedColor, setSelectedColor] = useState<PaletteItem | null>(
    palette?.[0] || null
  );

  useEffect(() => {
    setSelectedColor(palette?.[0] || null);
  }, [palette]);

  useEffect(() => {
    let isMounted = true;

    async function loadSvg() {
      setLoading(true);
      setFills({});
      try {
        const response = await fetch(svgUrl);
        const xmlText = await response.text();

        const parser = new XMLParser({
          ignoreAttributes: false,
          attributeNamePrefix: '',
          preserveOrder: true,
        });

        const parsed = parser.parse(xmlText);
        const extracted: SvgShape[] = [];
        let foundViewBox = '0 0 400 400';
        let counter = 0;

        const walk = (nodes: any[]) => {
          for (const node of nodes) {
            const keys = Object.keys(node).filter((k) => k !== ':@' && k !== '#text');
            for (const tag of keys) {
              const attrs = node[':@'] || {};
              if (tag === 'svg' && attrs.viewBox) {
                foundViewBox = attrs.viewBox;
              }
              if (['path', 'polygon', 'circle', 'rect', 'ellipse'].includes(tag)) {
                const rawNum = attrs['data-number'] ?? attrs['data-color'];
                const parsedNum = rawNum !== undefined ? Number(rawNum) : undefined;
                extracted.push({
                  id: attrs.id || `shape-${counter++}`,
                  tag,
                  attrs,
                  targetNumber: !Number.isNaN(parsedNum) ? parsedNum : undefined,
                });
              }
              if (Array.isArray(node[tag])) {
                walk(node[tag]);
              }
            }
          }
        };

        walk(parsed);

        if (isMounted) {
          setViewBox(foundViewBox);
          setShapes(extracted);
        }
      } catch (err) {
        console.error('Failed to parse SVG:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadSvg();
    return () => {
      isMounted = false;
    };
  }, [svgUrl]);

  const handleShapePress = (shape: SvgShape) => {
    if (!selectedColor) return;

    // In 'number' mode, enforce matching number if the SVG shape specifies one
    if (
      mode === 'number' &&
      shape.targetNumber !== undefined &&
      shape.targetNumber !== selectedColor.number
    ) {
      return;
    }

    const updated = { ...fills, [shape.id]: selectedColor.hex };
    setFills(updated);

    const colorableShapes = shapes.filter(
      (s) => s.attrs.fill !== 'none' && s.attrs.fill !== '#000000' && s.attrs.fill !== '#000'
    );
    if (
      colorableShapes.length > 0 &&
      colorableShapes.every((s) => Boolean(updated[s.id]))
    ) {
      onComplete();
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#FF595E" />
        <Text style={styles.loadingText}>Preparing canvas...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.canvasWrapper}>
        <Svg width="100%" height="100%" viewBox={viewBox}>
          {shapes.map((shape) => {
            const fill =
              fills[shape.id] ||
              (shape.attrs.fill && shape.attrs.fill !== 'none'
                ? shape.attrs.fill
                : '#FFFFFF');
            const stroke = shape.attrs.stroke || '#1E1E1E';
            const strokeWidth = shape.attrs['stroke-width'] || '2';

            const commonProps = {
              key: shape.id,
              fill,
              stroke,
              strokeWidth,
              onPress: () => handleShapePress(shape),
            };

            if (shape.tag === 'path' && shape.attrs.d) {
              return <Path {...commonProps} d={shape.attrs.d} />;
            }
            if (shape.tag === 'polygon' && shape.attrs.points) {
              return <Polygon {...commonProps} points={shape.attrs.points} />;
            }
            if (shape.tag === 'circle') {
              return (
                <Circle
                  {...commonProps}
                  cx={shape.attrs.cx}
                  cy={shape.attrs.cy}
                  r={shape.attrs.r}
                />
              );
            }
            if (shape.tag === 'rect') {
              return (
                <Rect
                  {...commonProps}
                  x={shape.attrs.x || '0'}
                  y={shape.attrs.y || '0'}
                  width={shape.attrs.width}
                  height={shape.attrs.height}
                  rx={shape.attrs.rx}
                />
              );
            }
            if (shape.tag === 'ellipse') {
              return (
                <Ellipse
                  {...commonProps}
                  cx={shape.attrs.cx}
                  cy={shape.attrs.cy}
                  rx={shape.attrs.rx}
                  ry={shape.attrs.ry}
                />
              );
            }
            return null;
          })}
        </Svg>
      </View>

      <View style={styles.paletteContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {palette.map((item) => {
            const isSelected = selectedColor?.number === item.number;
            return (
              <TouchableOpacity
                key={item.number}
                onPress={() => setSelectedColor(item)}
                style={[
                  styles.swatch,
                  { backgroundColor: item.hex },
                  isSelected && styles.swatchSelected,
                ]}
              >
                {mode === 'number' && (
                  <Text style={styles.swatchNumber}>{item.number}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFDF9' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#666', fontSize: 15 },
  canvasWrapper: {
    flex: 1,
    margin: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#EFECE6',
  },
  paletteContainer: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
    backgroundColor: '#FFFFFF',
  },
  swatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0DCD3',
  },
  swatchSelected: {
    borderColor: '#1E1E1E',
    borderWidth: 3,
    transform: [{ scale: 1.1 }],
  },
  swatchNumber: {
    fontWeight: '800',
    fontSize: 16,
    color: '#1E1E1E',
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 6,
    borderRadius: 8,
    overflow: 'hidden',
  },
});
