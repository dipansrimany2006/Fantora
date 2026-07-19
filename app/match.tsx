import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, shadow } from '../constants/theme';
import { fixtures } from '../data/mockData';
import GlowBackground from '../components/GlowBackground';

const { width } = Dimensions.get('window');

type ContestType = 'all' | 'h2h' | 'mega' | 'practice';

const CONTESTS = [
  {
    id: 'h2h',
    type: 'H2H',
    name: 'Head to Head',
    icon: 'people',
    prize: '◎ 0.10 SOL',
    entry: '◎ 0.05 SOL',
    spots: 2,
    filled: 1,
    badge: '1 vs 1',
    badgeColor: colors.accent,
    description: 'Battle one opponent head-to-head. Pick 11 players from both squads.',
  },
  {
    id: 'mega',
    type: 'MEGA',
    name: 'Mega Contest',
    icon: 'trophy',
    prize: '◎ 1.00 SOL',
    entry: '◎ 0.05 SOL',
    spots: 20,
    filled: 14,
    badge: 'Top 3 Win',
    badgeColor: colors.gold,
    description: 'Join up to 20 managers. Top 3 ranked fantasy squads split the prize pool.',
  },
  {
    id: 'practice',
    type: 'PRACTICE',
    name: 'Practice Match',
    icon: 'school',
    prize: 'FREE',
    entry: 'FREE',
    spots: 10,
    filled: 3,
    badge: 'No Entry',
    badgeColor: colors.blue,
    description: 'Practice with no real stakes. Perfect for testing your squad strategy.',
  },
];

function TeamBadge({ abbr, color, size = 60 }: { abbr: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '25', borderWidth: 2, borderColor: color + '70', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color, fontSize: size * 0.28, fontWeight: '900', letterSpacing: 0.5 }}>{abbr}</Text>
    </View>
  );
}

function ContestCard({ contest, onJoin }: { contest: typeof CONTESTS[0]; onJoin: () => void }) {
  const fillPct = (contest.filled / contest.spots) * 100;
  const spotsLeft = contest.spots - contest.filled;

  return (
    <View style={ccStyles.card}>
      {/* Header */}
      <View style={ccStyles.header}>
        <View style={ccStyles.headerLeft}>
          <Ionicons name={contest.icon as any} size={16} color={contest.badgeColor} />
          <Text style={[ccStyles.typeName, { color: contest.badgeColor }]}>{contest.type}</Text>
          <View style={[ccStyles.typeBadge, { backgroundColor: contest.badgeColor + '22', borderColor: contest.badgeColor + '44' }]}>
            <Text style={[ccStyles.typeBadgeText, { color: contest.badgeColor }]}>{contest.badge}</Text>
          </View>
        </View>
        <Ionicons name="information-circle-outline" size={18} color={colors.textMuted} />
      </View>

      {/* Prize & Entry row */}
      <View style={ccStyles.prizeRow}>
        <View style={ccStyles.prizeCol}>
          <Text style={ccStyles.label}>PRIZE POOL</Text>
          <Text style={[ccStyles.prize, contest.id === 'practice' && { color: colors.blue }]}>{contest.prize}</Text>
        </View>
        <View style={[ccStyles.prizeCol, { alignItems: 'center' }]}>
          <Text style={ccStyles.label}>ENTRY FEE</Text>
          <Text style={ccStyles.entry}>{contest.entry}</Text>
        </View>
        <View style={[ccStyles.prizeCol, { alignItems: 'flex-end' }]}>
          <Text style={ccStyles.label}>SPOTS LEFT</Text>
          <Text style={ccStyles.entry}>{spotsLeft}/{contest.spots}</Text>
        </View>
      </View>

      {/* Fill bar */}
      <View style={ccStyles.barTrack}>
        <View style={[ccStyles.barFill, { width: `${fillPct}%` as any, backgroundColor: contest.badgeColor }]} />
      </View>
      <View style={ccStyles.barLabels}>
        <Text style={ccStyles.barLabel}>{contest.filled} joined</Text>
        <Text style={ccStyles.barLabel}>{spotsLeft} left</Text>
      </View>

      {/* Description */}
      <Text style={ccStyles.desc}>{contest.description}</Text>

      {/* Join button */}
      <TouchableOpacity style={ccStyles.joinWrap} onPress={onJoin} activeOpacity={0.87}>
        <LinearGradient
          colors={contest.id === 'practice' ? [colors.blue, '#2266CC'] : [colors.accent, '#4A3DC4']}
          style={ccStyles.joinBtn}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        >
          <Text style={[ccStyles.joinText, contest.id === 'practice' && { color: '#fff' }]}>
            {contest.id === 'practice' ? 'PLAY FREE' : 'JOIN  ◎ ' + contest.entry.replace('◎ ', '')}
          </Text>
          <Ionicons name="arrow-forward" size={16} color={contest.id === 'practice' ? '#fff' : colors.accentText} />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

const ccStyles = StyleSheet.create({
  card:       { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadow.md },
  header:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typeName:   { fontSize: 13, fontWeight: '900', letterSpacing: 0.5 },
  typeBadge:  { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, borderWidth: 1 },
  typeBadgeText: { fontSize: 10, fontWeight: '800' },
  prizeRow:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  prizeCol:   { flex: 1 },
  label:      { fontSize: 9, fontWeight: '800', color: colors.textMuted, letterSpacing: 1, marginBottom: 3 },
  prize:      { fontSize: 16, fontWeight: '900', color: colors.accent },
  entry:      { fontSize: 14, fontWeight: '800', color: colors.textPrimary },
  barTrack:   { height: 5, backgroundColor: colors.surfaceHigh, borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  barFill:    { height: '100%', borderRadius: 3 },
  barLabels:  { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  barLabel:   { fontSize: 10, color: colors.textMuted, fontWeight: '600' },
  desc:       { fontSize: 12, color: colors.textSecondary, lineHeight: 17, marginBottom: spacing.md },
  joinWrap:   { borderRadius: radius.lg, overflow: 'hidden' },
  joinBtn:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 },
  joinText:   { fontSize: 15, fontWeight: '900', color: colors.accentText },
});

export default function MatchScreen() {
  const { fixtureId } = useLocalSearchParams<{ fixtureId: string }>();
  const router = useRouter();
  const fixture = fixtures.find((f) => f.id === fixtureId) ?? fixtures[0];
  const [activeFilter, setActiveFilter] = useState<ContestType>('all');

  const diff = fixture.kickoff.getTime() - Date.now();
  const mins = Math.max(0, Math.floor(diff / 60000));
  const hrs  = Math.floor(mins / 60);
  const mRem = mins % 60;
  const countdown = mins <= 0 ? 'LIVE NOW' : hrs > 0 ? `${hrs}h ${mRem}m` : `${mins}m`;

  const FILTERS: { key: ContestType; label: string }[] = [
    { key: 'all', label: 'All Contests' },
    { key: 'h2h', label: 'Head to Head' },
    { key: 'mega', label: 'Mega Contest' },
    { key: 'practice', label: 'Practice' },
  ];

  const filtered = activeFilter === 'all' ? CONTESTS : CONTESTS.filter((c) => c.id === activeFilter);

  return (
    <View style={st.root}>
      <GlowBackground />
      <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={st.headerCenter}>
          <Text style={st.headerTitle}>{fixture.homeAbbr} vs {fixture.awayAbbr}</Text>
          <Text style={st.headerSub}>{fixture.competition}</Text>
        </View>
        <TouchableOpacity style={st.backBtn} activeOpacity={0.7}>
          <Ionicons name="share-outline" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Match Hero */}
      <LinearGradient colors={['#1A1040', '#0D0828', colors.bg]} style={st.hero}>
        <View style={st.heroTeams}>
          <View style={st.heroTeam}>
            <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: fixture.homeColor + '25', borderWidth: 2, borderColor: fixture.homeColor + '70', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: fixture.homeColor, fontSize: 20, fontWeight: '900' }}>{fixture.homeAbbr}</Text>
            </View>
            <Text style={st.heroTeamName}>{fixture.homeTeam}</Text>
          </View>

          <View style={st.heroMid}>
            <Text style={st.heroVs}>VS</Text>
            {diff > 0 ? (
              <View style={st.countdownBadge}>
                <Ionicons name="time-outline" size={12} color={colors.accent} />
                <Text style={st.countdownText}>{countdown}</Text>
              </View>
            ) : (
              <View style={st.liveHeroBadge}>
                <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.red }} />
                <Text style={st.liveHeroText}>LIVE</Text>
              </View>
            )}
          </View>

          <View style={[st.heroTeam, { alignItems: 'flex-end' }]}>
            <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: fixture.awayColor + '25', borderWidth: 2, borderColor: fixture.awayColor + '70', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: fixture.awayColor, fontSize: 20, fontWeight: '900' }}>{fixture.awayAbbr}</Text>
            </View>
            <Text style={[st.heroTeamName, { textAlign: 'right' }]}>{fixture.awayTeam}</Text>
          </View>
        </View>

        {/* Stadium */}
        <View style={st.stadiumRow}>
          <Ionicons name="location-outline" size={12} color={colors.textMuted} />
          <Text style={st.stadiumText}>{fixture.stadium}</Text>
        </View>
      </LinearGradient>

      {/* Contest filter tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.filterScroll} contentContainerStyle={st.filterContent}>
        {FILTERS.map((f) => {
          const active = activeFilter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[st.filterTab, active && st.filterTabActive]}
              onPress={() => setActiveFilter(f.key)}
              activeOpacity={0.8}
            >
              <Text style={[st.filterText, active && st.filterTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Contests list */}
      <ScrollView style={st.scroll} contentContainerStyle={st.scrollContent} showsVerticalScrollIndicator={false}>
        {filtered.map((contest) => (
          <ContestCard
            key={contest.id}
            contest={contest}
            onJoin={() => router.push({ pathname: '/duel/lobby', params: { fixtureId: fixture.id, contestId: contest.id } })}
          />
        ))}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Create Team FAB */}
      <View style={st.fabBar}>
        <TouchableOpacity
          style={st.fabBtn}
          onPress={() => router.push({ pathname: '/duel/draft', params: { fixtureId: fixture.id, contestId: 'h2h' } })}
          activeOpacity={0.87}
        >
          <LinearGradient colors={[colors.accent, '#4A3DC4']} style={st.fabGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Ionicons name="people-outline" size={20} color={colors.accentText} />
            <Text style={st.fabText}>CREATE TEAM</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.accentText} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  root:      { flex: 1, backgroundColor: colors.bg },
  safe:      { flex: 1 },
  header:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn:   { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle:  { fontSize: 16, fontWeight: '800', color: colors.textPrimary },
  headerSub:    { fontSize: 11, color: colors.textMuted },
  hero:      { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  heroTeams: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  heroTeam:  { flex: 1, alignItems: 'flex-start', gap: 8 },
  heroTeamName: { fontSize: 13, fontWeight: '800', color: colors.textPrimary },
  heroMid:   { alignItems: 'center', gap: 6, paddingHorizontal: spacing.md },
  heroVs:    { fontSize: 20, fontWeight: '900', color: colors.textMuted },
  countdownBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.accent + '18', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.accent + '44' },
  countdownText:  { fontSize: 11, fontWeight: '800', color: colors.accent },
  liveHeroBadge:  { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.red + '18', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.red + '44' },
  liveHeroText:   { fontSize: 11, fontWeight: '900', color: colors.red, letterSpacing: 1 },
  stadiumRow: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'center', marginTop: spacing.xs },
  stadiumText: { fontSize: 11, color: colors.textMuted },
  filterScroll:  { maxHeight: 48, borderBottomWidth: 1, borderBottomColor: colors.border },
  filterContent: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center', paddingVertical: 8 },
  filterTab:     { paddingHorizontal: 16, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  filterTabActive: { backgroundColor: colors.accent + '22', borderColor: colors.accent },
  filterText:    { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  filterTextActive: { color: colors.accent },
  scroll:        { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  fabBar:    { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  fabBtn:    { borderRadius: radius.xl, overflow: 'hidden', ...shadow.accent },
  fabGrad:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  fabText:   { fontSize: 16, fontWeight: '900', color: colors.accentText },
});
