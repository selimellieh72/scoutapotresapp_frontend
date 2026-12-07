import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { Sponsor } from '../api/sponsors';
import { useTheme } from '../ui/theme';

export function SponsorCard({ sponsor }: { sponsor: Sponsor }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return <View style={styles.card}>
    <Text style={[styles.label, { color: colors.muted }]}>Sponsored</Text>
    <Image
      source={sponsor.image.url}
      style={[styles.artwork, { aspectRatio: sponsor.image.width / sponsor.image.height, backgroundColor: colors.paper }]}
      contentFit="contain"
      autoplay={false}
      accessibilityLabel={`Sponsor artwork from ${sponsor.name}`}
      onError={() => setFailed(true)}
    />
  </View>;
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 680,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  artwork: {
    width: '100%',
    maxHeight: 900,
  },
});
