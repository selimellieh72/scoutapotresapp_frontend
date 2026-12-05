import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import { setAudioModeAsync, useAudioPlaylist, useAudioPlaylistStatus } from 'expo-audio';
import { Icon } from '../ui/components';
import { useTheme } from '../ui/theme';

// Background music: three bundled songs that loop at a fixed low volume.
// Listeners can skip to the next song but cannot change the volume.
export const MUSIC_VOLUME = 0.15;

export const tracks = [
  { title: 'Santiano', source: require('../../assets/music/santiano.m4a') },
  { title: 'Red River Valley', source: require('../../assets/music/red-river-valley.m4a') },
  { title: 'Les Cosaques', source: require('../../assets/music/les-cosaques.m4a') },
] as const;

type Music = {
  title: string;
  index: number;
  playing: boolean;
  next: () => void;
  /** Pause the music while something else (an unmuted video) needs the sound. */
  hold: (id: string, holding: boolean) => void;
};

const MusicContext = createContext<Music>({ title: tracks[0].title, index: 0, playing: false, next: () => {}, hold: () => {} });
export const useMusic = () => useContext(MusicContext);

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const sources = useMemo(() => tracks.map(track => track.source), []);
  const playlist = useAudioPlaylist({ sources, loop: 'all' });
  const status = useAudioPlaylistStatus(playlist);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [holders, setHolders] = useState<ReadonlySet<string>>(new Set());
  // Browsers block autoplay until the visitor interacts with the page.
  const [unlocked, setUnlocked] = useState(Platform.OS !== 'web');

  useEffect(() => {
    // Respect the iOS silent switch and never stop music the user is already listening to elsewhere.
    void setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    const sub = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (unlocked || typeof document === 'undefined') return;
    const unlock = () => setUnlocked(true);
    document.addEventListener('pointerdown', unlock, { once: true });
    document.addEventListener('keydown', unlock, { once: true });
    return () => { document.removeEventListener('pointerdown', unlock); document.removeEventListener('keydown', unlock); };
  }, [unlocked]);

  // The volume is fixed: reapply it whenever the track changes so it can never drift.
  useEffect(() => { playlist.volume = MUSIC_VOLUME; playlist.muted = false; }, [playlist, status.currentIndex]);

  const shouldPlay = unlocked && foreground && holders.size === 0;
  useEffect(() => {
    if (shouldPlay) playlist.play();
    else playlist.pause();
  }, [playlist, shouldPlay]);

  const next = useCallback(() => {
    playlist.next();
    if (shouldPlay) playlist.play();
  }, [playlist, shouldPlay]);

  const hold = useCallback((id: string, holding: boolean) => setHolders(current => {
    if (current.has(id) === holding) return current;
    const updated = new Set(current);
    if (holding) updated.add(id); else updated.delete(id);
    return updated;
  }), []);

  const index = Math.min(Math.max(status.currentIndex ?? 0, 0), tracks.length - 1);
  const value = useMemo<Music>(() => ({ title: tracks[index]!.title, index, playing: status.playing, next, hold }),
    [index, status.playing, next, hold]);
  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

/** Compact "now playing" pill with a skip button, for headers. */
export function MusicPill() {
  const { colors } = useTheme();
  const music = useMusic();
  return <Pressable accessibilityRole="button" accessibilityLabel={`Background music: ${music.title}. Play next song`} hitSlop={6}
    onPress={music.next}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, maxWidth: 170, paddingLeft: 11, paddingRight: 9,
      borderRadius: 17, backgroundColor: colors.paper, opacity: pressed ? 0.65 : 1 })}>
    <Icon name="music" size={14} color={music.playing ? colors.primary : colors.muted} />
    <Text numberOfLines={1} style={{ flexShrink: 1, color: colors.ink, fontSize: 12, fontWeight: '600' }}>{music.title}</Text>
    <Icon name="skip-forward" size={14} color={colors.ink} />
  </Pressable>;
}

/** Settings section: shows the current song and lets the user skip to the next one. */
export function MusicSetting() {
  const { colors, styles } = useTheme();
  const music = useMusic();
  return <View style={{ gap: 10 }}>
    <Text style={styles.label}>Background music</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingLeft: 14, borderRadius: 16, backgroundColor: colors.paper }}>
      <Icon name="music" size={18} color={music.playing ? colors.primary : colors.muted} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ color: colors.ink, fontSize: 15, fontWeight: '600' }}>{music.title}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Song {music.index + 1} of {tracks.length}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Play next song" onPress={music.next}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: 12,
          backgroundColor: colors.surface, opacity: pressed ? 0.65 : 1 })}>
        <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '600' }}>Next</Text>
        <Icon name="skip-forward" size={15} color={colors.ink} />
      </Pressable>
    </View>
  </View>;
}
