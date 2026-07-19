import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, shadow } from '../../constants/theme';
import { fixtures } from '../../data/mockData';
import GlowBackground from '../../components/GlowBackground';

const CONTEST_INFO: Record<string, { id: string; name: string; prize: string; entry: string; format: string; description: string; color: string }> = {
  h2h:      { id: 'h2h',      name: 'Head to Head',  prize: '◎ 0.10 SOL', entry: '◎ 0.05 SOL', format: '1 vs 1',   description: 'Winner takes all — highest fantasy points wins the prize instantly via Solana.', color: colors.accent },
  mega:     { id: 'mega',     name: 'Mega Contest',  prize: '◎ 1.00 SOL', entry: '◎ 0.05 SOL', format: 'Top 3 Win', description: 'Compete against 19 other managers. Top 3 ranked teams split the total prize pool.', color: colors.gold },
  practice: { id: 'practice', name: 'Practice',      prize: 'FREE',        entry: 'FREE',        format: 'No Stakes', description: 'No entry fee, no rewards — just a fun way to test your team strategy.', color: colors.blue },
};

export default function LobbyScreen() {
  const { fixtureId, contestId } = useLocalSearchParams<{ fixtureId: string; contestId: string }>();
  const router = useRouter();
  const fixture = fixtures.find((f) => f.id === fixtureId) ?? fixtures[0];
  const contest = CONTEST_INFO[contestId ?? 'h2h'] ?? CONTEST_INFO.h2h;

  const [joinCode, setJoinCode] = useState('');
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [createdCode, setCreatedCode] = useState('');

  const diff = fixture.kickoff.getTime() - Date.now();
  const mins = Math.max(0, Math.floor(diff / 60000));
  const countdown = mins === 0 ? 'LIVE' : mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)}h ${mins % 60}m`;

  function handleCreate() {
    const code = 'MDL-' + Math.random().toString(36).toUpperCase().slice(2, 7);
    setCreatedCode(code);
  }

  function handleJoinWithCode() {
    if (!joinCode.trim()) {
      Alert.alert('Enter Code', 'Please enter a valid duel code.');
      return;
    }
    router.push({ pathname: '/duel/draft', params: { fixtureId, contestId: contestId ?? 'h2h' } });
  }

  return (
    <View style={st.root}>
      <GlowBackground />
      <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>{contest.name}</Text>
        <TouchableOpacity style={st.backBtn} activeOpacity={0.7}>
          <Ionicons name="share-social-outline" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={st.content}>
        {/* Match card */}
        <LinearGradient colors={['#1A1040', '#0D0828']} style={st.matchCard}>
          <View style={st.matchTeams}>
            <View style={st.matchTeam}>
              <View style={[st.matchBadge, { backgroundColor: fixture.homeColor + '30', borderColor: fixture.homeColor }]}>
                <Text style={[st.matchAbbr, { color: fixture.homeColor }]}>{fixture.homeAbbr}</Text>
              </View>
              <Text style={st.matchTeamName} numberOfLines={1}>{fixture.homeTeam}</Text>
            </View>
            <View style={st.matchMid}>
              <Text style={st.matchVs}>VS</Text>
              <View style={st.countdownPill}>
                <Ionicons name="time-outline" size={12} color={colors.accent} />
                <Text style={st.countdownText}>{countdown}</Text>
              </View>
            </View>
            <View style={[st.matchTeam, { alignItems: 'flex-end' }]}>
              <View style={[st.matchBadge, { backgroundColor: fixture.awayColor + '30', borderColor: fixture.awayColor }]}>
                <Text style={[st.matchAbbr, { color: fixture.awayColor }]}>{fixture.awayAbbr}</Text>
              </View>
              <Text style={[st.matchTeamName, { textAlign: 'right' }]} numberOfLines={1}>{fixture.awayTeam}</Text>
            </View>
          </View>
          <Text style={st.matchComp}>{fixture.competition}  •  {fixture.stadium}</Text>
        </LinearGradient>

        {/* Contest stats */}
        <View style={st.statsRow}>
          {[
            { icon: 'wallet-outline',   label: 'PRIZE POOL', value: contest.prize,  color: contest.color },
            { icon: 'people-outline',   label: 'FORMAT',     value: contest.format, color: colors.textPrimary },
            { icon: 'flash-outline',    label: 'PAYOUT',     value: 'Instant',      color: colors.textPrimary },
          ].map((stat, i) => (
            <View key={i} style={st.statCard}>
              <Ionicons name={stat.icon as any} size={18} color={stat.color} />
              <Text style={[st.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={st.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Description */}
        <View style={st.descCard}>
          <Ionicons name="information-circle-outline" size={18} color={colors.accent} />
          <Text style={st.descText}>{contest.description}</Text>
        </View>

        {/* How it works */}
        <Text style={st.sectionTitle}>HOW IT WORKS</Text>
        {[
          { n: '1', icon: 'people-outline',    text: 'Pick 11 players (GK, DEF, MID, FWD) within 100 credit budget' },
          { n: '2', icon: 'star-outline',      text: 'Choose a Captain (2× pts) and Vice-Captain (1.5× pts)' },
          { n: '3', icon: 'radio-outline',     text: 'Earn fantasy points live as players score, assist & save' },
          { n: '4', icon: 'trophy-outline',    text: 'Highest points wins — Solana payout direct to your wallet' },
        ].map((step, i, arr) => (
          <View key={i} style={st.stepRow}>
            <View style={st.stepLeft}>
              <View style={[st.stepNumWrap, { borderColor: contest.color + '60' }]}>
                <Text style={[st.stepNum, { color: contest.color }]}>{step.n}</Text>
              </View>
              {i < arr.length - 1 && <View style={st.stepLine} />}
            </View>
            <View style={st.stepRight}>
              <View style={st.stepIconWrap}>
                <Ionicons name={step.icon as any} size={16} color={contest.color} />
              </View>
              <Text style={st.stepText}>{step.text}</Text>
            </View>
          </View>
        ))}

        {/* Entry fee card */}
        <View style={st.entryCard}>
          <View style={st.entryRow}>
            <View>
              <Text style={st.entryLabel}>ENTRY FEE (per player)</Text>
              <Text style={st.entryVal}>{contest.entry}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={st.entryLabel}>YOU CAN WIN</Text>
              <Text style={[st.entryVal, { color: contest.color }]}>{contest.prize}</Text>
            </View>
          </View>
          {contest.prize !== 'FREE' && (
            <View style={st.entryNote}>
              <Ionicons name="shield-checkmark-outline" size={14} color={colors.accent} />
              <Text style={st.entryNoteText}>Funds held in Solana escrow · auto-released on result</Text>
            </View>
          )}
        </View>

        {/* Created code display */}
        {!!createdCode && (
          <View style={st.codeCard}>
            <Text style={st.codeLabel}>YOUR DUEL CODE</Text>
            <Text style={st.codeValue}>{createdCode}</Text>
            <Text style={st.codeHint}>Share with your opponent to invite them</Text>
          </View>
        )}

        {/* Join with code input */}
        {showJoinInput && (
          <View style={st.joinInputCard}>
            <Text style={st.joinInputLabel}>ENTER DUEL CODE</Text>
            <TextInput
              style={st.joinInput}
              value={joinCode}
              onChangeText={setJoinCode}
              placeholder="MDL-XXXXX"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              returnKeyType="go"
              onSubmitEditing={handleJoinWithCode}
            />
            <TouchableOpacity style={st.joinSubmitBtn} onPress={handleJoinWithCode} activeOpacity={0.87}>
              <Text style={st.joinSubmitText}>JOIN DUEL</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Bottom CTAs */}
      <View style={st.footer}>
        <TouchableOpacity
          style={st.primaryBtnWrap}
          onPress={() => router.push({ pathname: '/duel/draft', params: { fixtureId, contestId: contestId ?? 'h2h' } })}
          activeOpacity={0.87}
        >
          <LinearGradient colors={[contest.color, contest.color + 'CC']} style={st.primaryBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Ionicons name="people-outline" size={20} color={contest.id === 'practice' ? '#fff' : colors.accentText} />
            <Text style={[st.primaryBtnText, contest.id === 'practice' && { color: '#fff' }]}>CREATE TEAM</Text>
            <Ionicons name="arrow-forward" size={20} color={contest.id === 'practice' ? '#fff' : colors.accentText} />
          </LinearGradient>
        </TouchableOpacity>

        <View style={st.secondaryRow}>
          <TouchableOpacity
            style={[st.secondaryBtn, { flex: 1 }]}
            onPress={() => { handleCreate(); setShowJoinInput(false); }}
            activeOpacity={0.8}
          >
            <Ionicons name="link-outline" size={16} color={colors.accent} />
            <Text style={st.secondaryText}>Create Code</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[st.secondaryBtn, { flex: 1 }]}
            onPress={() => { setShowJoinInput((v) => !v); setCreatedCode(''); }}
            activeOpacity={0.8}
          >
            <Ionicons name="enter-outline" size={16} color={colors.textSecondary} />
            <Text style={[st.secondaryText, { color: colors.textSecondary }]}>Join with Code</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => router.push({ pathname: '/duel/draft', params: { fixtureId, contestId: 'practice' } })}
          activeOpacity={0.8}
        >
          <Text style={st.demoLink}>Play Practice Match (free)</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  safe:    { flex: 1 },
  header:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  content: { padding: spacing.lg, paddingBottom: 0 },

  matchCard:   { borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg },
  matchTeams:  { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  matchTeam:   { flex: 1, alignItems: 'flex-start', gap: 8 },
  matchBadge:  { width: 64, height: 64, borderRadius: 32, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  matchAbbr:   { fontSize: 18, fontWeight: '900', letterSpacing: 0.5 },
  matchTeamName: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  matchMid:    { alignItems: 'center', gap: 8, paddingHorizontal: spacing.md },
  matchVs:     { fontSize: 18, fontWeight: '900', color: colors.textMuted },
  countdownPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.accent + '18', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.accent + '44' },
  countdownText: { fontSize: 12, fontWeight: '800', color: colors.accent },
  matchComp:   { textAlign: 'center', fontSize: 11, color: colors.textMuted, fontWeight: '600' },

  statsRow:    { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  statCard:    { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.border },
  statValue:   { fontSize: 13, fontWeight: '900', color: colors.textPrimary },
  statLabel:   { fontSize: 9, fontWeight: '800', color: colors.textMuted, letterSpacing: 1 },

  descCard:    { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.surfaceMid, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.accent + '30', alignItems: 'flex-start' },
  descText:    { flex: 1, fontSize: 13, color: colors.textSecondary, lineHeight: 18 },

  sectionTitle: { fontSize: 10, fontWeight: '900', color: colors.textMuted, letterSpacing: 1.5, marginBottom: spacing.md },

  stepRow:   { flexDirection: 'row', marginBottom: 0, gap: spacing.sm },
  stepLeft:  { alignItems: 'center', width: 32 },
  stepNumWrap: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  stepNum:   { fontSize: 12, fontWeight: '900' },
  stepLine:  { width: 1.5, flex: 1, backgroundColor: colors.border, marginVertical: 2 },
  stepRight: { flex: 1, flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', paddingBottom: spacing.md },
  stepIconWrap: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepText:  { flex: 1, fontSize: 13, color: colors.textSecondary, lineHeight: 18, paddingTop: 6 },

  entryCard:   { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border },
  entryRow:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  entryLabel:  { fontSize: 10, fontWeight: '800', color: colors.textMuted, letterSpacing: 1, marginBottom: 4 },
  entryVal:    { fontSize: 18, fontWeight: '900', color: colors.textPrimary },
  entryNote:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  entryNoteText: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },

  codeCard:    { backgroundColor: colors.accent + '14', borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.accent + '40', alignItems: 'center', gap: spacing.sm },
  codeLabel:   { fontSize: 10, fontWeight: '900', color: colors.accent, letterSpacing: 1.5 },
  codeValue:   { fontSize: 28, fontWeight: '900', color: colors.textPrimary, letterSpacing: 4, fontVariant: ['tabular-nums'] },
  codeHint:    { fontSize: 12, color: colors.textMuted },

  joinInputCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  joinInputLabel: { fontSize: 10, fontWeight: '900', color: colors.textMuted, letterSpacing: 1.5 },
  joinInput:   { backgroundColor: colors.surfaceHigh, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: 14, color: colors.textPrimary, fontSize: 18, fontWeight: '800', borderWidth: 1, borderColor: colors.border, letterSpacing: 3, textAlign: 'center' },
  joinSubmitBtn: { backgroundColor: colors.surfaceHigh, borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  joinSubmitText: { fontSize: 14, fontWeight: '800', color: colors.textSecondary },

  footer:       { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, paddingTop: spacing.md, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  primaryBtnWrap: { borderRadius: radius.xl, overflow: 'hidden', ...shadow.accent },
  primaryBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  primaryBtnText: { fontSize: 16, fontWeight: '900', color: colors.accentText, flex: 1, textAlign: 'center' },
  secondaryRow: { flexDirection: 'row', gap: spacing.sm },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: 13, borderWidth: 1, borderColor: colors.accent + '60' },
  secondaryText: { fontSize: 13, fontWeight: '800', color: colors.accent },
  demoLink:     { textAlign: 'center', fontSize: 13, color: colors.textMuted, textDecorationLine: 'underline', paddingVertical: 6 },
});
