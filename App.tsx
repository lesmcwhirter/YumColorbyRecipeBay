import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { createClient } from '@supabase/supabase-js';
import ColoringCanvas from './components/ColoringCanvas';

// Uses Expo Environment Variables if set, with your project URL as fallback
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://ocvbyroyudtsyptzrfid.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_2D2yDFlVq8lhujgyu5E7iA_HKxaSMwZ';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

type ColoringPage = {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: number;
  svg_url: string;
  thumbnail_url: string;
  palette_json: { number: number; hex: string; name: string }[];
  fun_fact: string;
};

export default function App() {
  const [pages, setPages] = useState<ColoringPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState<ColoringPage | null>(null);
  const [mode, setMode] = useState<'number' | 'free'>('number');

  useEffect(() => {
    loadPages();
  }, []);

  const loadPages = async () => {
    try {
      const { data, error } = await supabase
        .from('coloring_pages')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;
      if (data) setPages(data);
    } catch (err: any) {
      Alert.alert('Connection Issue', err.message || 'Could not load food pages.');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = () => {
    if (!activePage) return;
    Alert.alert(
      'Delicious Masterpiece!',
      `Fun Food Fact:\n\n${activePage.fun_fact}`,
      [{ text: 'Awesome!', style: 'default' }]
    );
  };

  // --- COLORING SCREEN ---
  if (activePage) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setActivePage(null)} style={styles.backButton}>
            <Text style={styles.backText}>← Gallery</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle} numberOfLines={1}>
            {activePage.title}
          </Text>

          <TouchableOpacity
            onPress={() => setMode(mode === 'number' ? 'free' : 'number')}
            style={styles.modeToggle}
          >
            <Text style={styles.modeText}>
              {mode === 'number' ? '123 Mode' : 'Free Color'}
            </Text>
          </TouchableOpacity>
        </View>

        <ColoringCanvas
          svgUrl={activePage.svg_url}
          palette={activePage.palette_json}
          mode={mode}
          onComplete={handleComplete}
        />
      </SafeAreaView>
    );
  }

  // --- GALLERY SCREEN ---
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.galleryHeader}>
        <Text style={styles.appTitle}>YumColor</Text>
        <Text style={styles.appSubtitle}>Pick a tasty dish to color</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#FF595E" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={pages}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => setActivePage(item)}
              activeOpacity={0.8}
            >
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.category}</Text>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDifficulty}>
                {'★'.repeat(item.difficulty)}
                {'☆'.repeat(4 - item.difficulty)}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFDF9' },
  galleryHeader: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  appTitle: { fontSize: 32, fontWeight: '800', color: '#1E1E1E' },
  appSubtitle: { fontSize: 16, color: '#666', marginTop: 4 },
  grid: { paddingHorizontal: 14, paddingBottom: 30 },
  row: { justifyContent: 'space-between', marginBottom: 14 },
  card: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#EFECE6',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF0F3',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 10,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#D62828' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#1E1E1E', marginBottom: 8 },
  cardDifficulty: { fontSize: 14, color: '#FFB703' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
  },
  backButton: { paddingVertical: 6, paddingHorizontal: 10 },
  backText: { fontSize: 16, fontWeight: '600', color: '#D62828' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1E1E1E', maxWidth: '45%' },
  modeToggle: {
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  modeText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
