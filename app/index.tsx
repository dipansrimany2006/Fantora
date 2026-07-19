import React, { useRef, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Animated, Dimensions, Platform, Image, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { fixtures as mockFixtures, Fixture } from '../data/mockData';
import { fetchFixtures, mapToFixture } from '../services/txodds';
import { getTeamData } from '../data/worldCupTeams';
import GlowBackground from '../components/GlowBackground';

const { width } = Dimensions.get('window');

// ── Local colour palette ──────────────────────────────────────────────────────
const C = {
  bg:          '#04030A',
  surface:     '#0F0E22',
  surfaceHigh: '#161530',
  purple:      '#6B5CF8',
  purpleDim:   'rgba(107,92,248,0.22)',
  purpleLight: '#8B7CFA',
  liveRed:     '#FF4B4B',
  gold:        '#FFB800',
  text:        '#FFFFFF',
  textSub:     'rgba(255,255,255,0.60)',
  textMuted:   'rgba(255,255,255,0.35)',
  border:      'rgba(255,255,255,0.08)',
  navBg:       '#0A0919',
};

// Card gradient pairs per fixture (index → [from, to])
const CARD_GRADIENTS: [string, string][] = [
  ['#1C1856', '#09091A'],
  ['#0C2E2A', '#09091A'],
  ['#2A1040', '#09091A'],
  ['#0A2A10', '#09091A'],
];

const SPORTS = [
  { label: 'Football',   icon: '⚽', color: C.purple },
  { label: 'Basketball', icon: '🏀', color: '#E87C25' },
  { label: 'Tennis',     icon: '🎾', color: '#8BC34A' },
  { label: 'Cricket',    icon: '🏏', color: '#29B6F6' },
];

// ── Pulsing live dot ─────────────────────────────────────────────────────────
function LiveDot() {
  const anim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(anim, { toValue: 0.25, duration: 600, useNativeDriver: true }),
      Animated.timing(anim, { toValue: 1,    duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.liveRed, opacity: anim }} />;
}

// ── Mock fan avatars ─────────────────────────────────────────────────────────
const AVATAR_COLORS = ['#6B5CF8', '#29B6F6', '#FF6B6B', '#FFB800', '#4CAF50'];
function FanAvatars() {
  return (
    <View style={fa.row}>
      {AVATAR_COLORS.slice(0, 3).map((c, i) => (
        <View key={i} style={[fa.avatar, { backgroundColor: c, marginLeft: i === 0 ? 0 : -10, zIndex: 3 - i }]}>
          <Ionicons name="person" size={13} color="rgba(255,255,255,0.8)" />
        </View>
      ))}
      <View style={[fa.countPill]}>
        <Text style={fa.countText}>5k+</Text>
      </View>
    </View>
  );
}
const fa = StyleSheet.create({
  row:       { flexDirection: 'row', alignItems: 'center' },
  avatar:    { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  countPill: { marginLeft: 6, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  countText: { fontSize: 11, fontWeight: '800', color: C.textSub },
});

// ── Format kickoff countdown ─────────────────────────────────────────────────
function formatDiff(kickoff: Date) {
  const diff = kickoff.getTime() - Date.now();
  if (diff <= 0) return null; // live
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

// ── Match card ───────────────────────────────────────────────────────────────
function MatchCard({ fixture, index, onPress }: { fixture: Fixture; index: number; onPress: () => void }) {
  const [gradFrom, gradTo] = CARD_GRADIENTS[index % CARD_GRADIENTS.length];
  const countdown = formatDiff(fixture.kickoff);
  const isLive    = !countdown;
  const homeScore = isLive ? Math.floor(Math.random() * 3) : 0;  // Mock for demo
  const awayScore = isLive ? Math.floor(Math.random() * 2) : 0;

  return (
    <TouchableOpacity style={mc.card} onPress={onPress} activeOpacity={0.9}>
      <LinearGradient
        colors={[gradFrom, gradTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={mc.gradient}
      >
        {/* Subtle glow overlay */}
        <View style={[mc.glow, { backgroundColor: gradFrom + '55' }]} />

        {/* Main content row */}
        <View style={mc.row}>
          {/* Home team */}
          <View style={mc.teamCol}>
            <View style={mc.badge}>
              <Image source={{ uri: fixture.homeLogo }} style={mc.logo} resizeMode="cover" />
            </View>
            <Text style={mc.teamName}>{fixture.homeTeam}</Text>
          </View>

          {/* Center: live/time + score */}
          <View style={mc.center}>
            {isLive ? (
              <View style={mc.liveBadge}>
                <Text style={mc.liveIcon}>📹</Text>
                <Text style={mc.liveText}>LIVE</Text>
              </View>
            ) : (
              <View style={mc.upcomingBadge}>
                <Ionicons name="time-outline" size={11} color={C.textMuted} />
                <Text style={mc.upcomingText}>in {countdown}</Text>
              </View>
            )}

            <View style={mc.timePill}>
              <Text style={mc.timePillText}>{isLive ? '1ST' : fixture.competition.split(' ')[0]}</Text>
              {isLive
                ? <Text style={mc.timePillText}>
                    {String(Math.floor(Math.random() * 45)).padStart(2,'0')}:
                    {String(Math.floor(Math.random() * 59)).padStart(2,'0')}
                  </Text>
                : <Text style={mc.timePillText}>{fixture.stadium.split(' ')[0]}</Text>
              }
            </View>

            <Text style={mc.score}>
              {isLive ? `${homeScore}:${awayScore}` : '—:—'}
            </Text>
          </View>

          {/* Away team */}
          <View style={[mc.teamCol, { alignItems: 'flex-end' }]}>
            <View style={mc.badge}>
              <Image source={{ uri: fixture.awayLogo }} style={mc.logo} resizeMode="cover" />
            </View>
            <Text style={[mc.teamName, { textAlign: 'right' }]}>{fixture.awayTeam}</Text>
          </View>
        </View>

        {/* Bottom row: fan rush */}
        <View style={mc.bottomRow}>
          <Text style={mc.fanLabel}>
            {index % 2 === 0 ? 'Live Fan Rush' : 'Placed by Fans'}
          </Text>
          <View style={mc.fanRight}>
            <View style={mc.arrow}>
              <View style={mc.arrowLine} />
              <Ionicons name="arrow-forward" size={14} color={C.textMuted} style={{ marginLeft: -2 }} />
            </View>
            <FanAvatars />
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const mc = StyleSheet.create({
  card:     { marginBottom: 16, borderRadius: 24, overflow: 'hidden' },
  gradient: { borderRadius: 24, padding: 20, paddingBottom: 16 },
  glow:     { position: 'absolute', left: 0, top: 0, width: '40%', height: '100%', borderRadius: 24 },

  row:      { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  teamCol:  { flex: 1, alignItems: 'flex-start', gap: 10 },
  badge:    { width: 72, height: 72, borderRadius: 36, overflow: 'hidden' },
  logo:     { width: '100%', height: '100%' },
  teamName: { fontSize: 14, fontWeight: '700', color: C.text },

  center:   { alignItems: 'center', gap: 6, paddingHorizontal: 8 },
  liveBadge:{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.liveRed + '22', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: C.liveRed + '55' },
  liveIcon: { fontSize: 12 },
  liveText: { fontSize: 12, fontWeight: '900', color: C.liveRed, letterSpacing: 1 },
  upcomingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  upcomingText:  { fontSize: 11, fontWeight: '700', color: C.textMuted },
  timePill: { backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, alignItems: 'center', gap: 2 },
  timePillText: { fontSize: 12, fontWeight: '700', color: C.textSub },
  score:    { fontSize: 40, fontWeight: '900', color: C.text, letterSpacing: -1, lineHeight: 44 },

  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)', paddingTop: 14, marginTop: 2 },
  fanLabel:  { fontSize: 13, fontWeight: '600', color: C.textSub },
  fanRight:  { flexDirection: 'row', alignItems: 'center', gap: 10 },
  arrow:     { flexDirection: 'row', alignItems: 'center' },
  arrowLine: { width: 28, height: 1.5, backgroundColor: C.textMuted },
});

// ── Sport tab ────────────────────────────────────────────────────────────────
function SportTab({ sport, active, onPress }: { sport: typeof SPORTS[0]; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[st.tab, active && { backgroundColor: C.purple }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={[st.iconWrap, active && { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
        <Text style={{ fontSize: 18 }}>{sport.icon}</Text>
      </View>
      <Text style={[st.label, active && { color: C.text }]}>{sport.label}</Text>
    </TouchableOpacity>
  );
}
const st = StyleSheet.create({
  tab:      { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 50, backgroundColor: C.surface, marginRight: 10 },
  iconWrap: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  label:    { fontSize: 14, fontWeight: '700', color: C.textSub },
});

// ── Bottom nav ───────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { key: 'home',    icon: 'home',         iconOut: 'home-outline'         },
  { key: 'play',    icon: 'play-circle',  iconOut: 'play-circle-outline'  },
  { key: 'trophy',  icon: 'trophy',       iconOut: 'trophy-outline'       },
  { key: 'settings',icon: 'settings',     iconOut: 'settings-outline'     },
];

// ── Loading skeleton card ─────────────────────────────────────────────────────
function SkeletonCard() {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 0.7, duration: 700, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.3, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View style={[sk.card, { opacity }]}>
      <View style={sk.row}>
        <View style={sk.circle} />
        <View style={sk.mid} />
        <View style={sk.circle} />
      </View>
    </Animated.View>
  );
}
const sk = StyleSheet.create({
  card:   { marginBottom: 16, borderRadius: 24, backgroundColor: '#0F0E22', height: 130, padding: 20 },
  row:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1 },
  circle: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.08)' },
  mid:    { flex: 1, height: 40, marginHorizontal: 16, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
});

// ── Main screen ──────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const router       = useRouter();
  const [sport, setSport] = useState(0);
  const [navTab, setNavTab] = useState('home');
  const [liveFixtures, setLiveFixtures] = useState<Fixture[]>(mockFixtures);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        console.log('[TxOdds] Fetching fixtures...');
        const txFixtures = await fetchFixtures();
        if (cancelled) return;
        console.log(`[TxOdds] Got ${txFixtures.length} fixtures`, txFixtures.slice(0, 2));
        if (txFixtures.length > 0) {
          const mapped = txFixtures.map((txf) => mapToFixture(txf, getTeamData));
          setLiveFixtures(mapped);
        } else {
          console.warn('[TxOdds] Empty fixture list — using mock data');
          setLiveFixtures(mockFixtures);
        }
      } catch (err) {
        console.warn('[TxOdds] fetchFixtures error — falling back to mock data:', err);
        if (!cancelled) setLiveFixtures(mockFixtures);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <View style={s.root}>
      {/* Aceternity-style animated violet glow — top-right corner */}
      <GlowBackground />

      <SafeAreaView style={s.safeWrap} edges={['top']}>

        {/* ── Header ── */}
        <View style={s.header}>
          <View style={s.userRow}>
            {/* Avatar */}
            <View style={s.avatar}>
              <Ionicons name="person" size={24} color="rgba(255,255,255,0.7)" />
            </View>
            <View>
              <Text style={s.greeting}>Hi 👋</Text>
              <Text style={s.userName}>Alice Johnson</Text>
            </View>
          </View>

          {/* Bell */}
          <TouchableOpacity style={s.bell} activeOpacity={0.8}>
            <Ionicons name="notifications-outline" size={22} color={C.text} />
          </TouchableOpacity>
        </View>

        {/* ── Sport tabs ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.sportScroll}
          style={s.sportScrollWrap}
        >
          {SPORTS.map((sp, i) => (
            <SportTab key={sp.label} sport={sp} active={sport === i} onPress={() => setSport(i)} />
          ))}
        </ScrollView>

        {/* ── Main content ── */}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
          {/* Section header */}
          <View style={s.sectionRow}>
            <Text style={s.sectionTitle}>Live Match</Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={s.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          {/* Match cards */}
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            liveFixtures.map((fixture, i) => (
              <MatchCard
                key={fixture.id}
                fixture={fixture}
                index={i}
                onPress={() =>
                  router.push({
                    pathname: '/match',
                    params: {
                      fixtureId: fixture.id,
                      txFixtureId: fixture.txFixtureId != null ? String(fixture.txFixtureId) : '',
                    },
                  })
                }
              />
            ))
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

      </SafeAreaView>

      {/* ── Bottom nav (absolute, sits on top of scroll) ── */}
      <View style={s.navWrap}>
        <View style={s.navPill}>
          {NAV_ITEMS.map((item) => {
            const isActive = navTab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={s.navItem}
                onPress={() => {
                  setNavTab(item.key);
                  if (item.key === 'play') {
                    const first = liveFixtures[0];
                    router.push({
                      pathname: '/match',
                      params: {
                        fixtureId: first?.id ?? 'f1',
                        txFixtureId: first?.txFixtureId != null ? String(first.txFixtureId) : '',
                      },
                    });
                  }
                }}
                activeOpacity={0.8}
              >
                <View style={[s.navCircle, isActive && s.navCircleActive]}>
                  <Ionicons
                    name={(isActive ? item.icon : item.iconOut) as any}
                    size={22}
                    color={isActive ? '#fff' : 'rgba(255,255,255,0.45)'}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root:    { flex: 1, backgroundColor: C.bg },
  safeWrap:{ flex: 1 },

  // Header
  header:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 8, paddingBottom: 20 },
  userRow:  { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar:   { width: 52, height: 52, borderRadius: 26, backgroundColor: C.surfaceHigh, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.12)' },
  greeting: { fontSize: 13, color: C.textSub, fontWeight: '500', marginBottom: 1 },
  userName: { fontSize: 18, fontWeight: '800', color: C.text },
  bell:     { width: 46, height: 46, borderRadius: 23, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)' },

  // Sport tabs
  sportScrollWrap: { paddingLeft: 24, marginBottom: 8, flexGrow: 0 },
  sportScroll:     { paddingRight: 24, alignItems: 'center' },

  // Content
  content:  { paddingHorizontal: 20, paddingTop: 20 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  sectionTitle: { fontSize: 22, fontWeight: '800', color: C.text },
  seeAll:       { fontSize: 14, fontWeight: '600', color: C.textSub },

  // Bottom nav
  navWrap:      { position: 'absolute', bottom: Platform.OS === 'ios' ? 28 : 16, left: 0, right: 0, alignItems: 'center' },
  navPill:      { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1C1C29', borderRadius: 50, paddingHorizontal: 10, paddingVertical: 10, gap: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.6, shadowRadius: 24, elevation: 14 },
  navItem:      { alignItems: 'center', justifyContent: 'center' },
  navCircle:      { width: 50, height: 50, borderRadius: 25, backgroundColor: '#1C1C29', alignItems: 'center', justifyContent: 'center' },
  navCircleActive:{ backgroundColor: C.purple },
});
