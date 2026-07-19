import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Animated, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, shadow } from '../../constants/theme';
import GlowBackground from '../../components/GlowBackground';
import {
  fixtures, getPlayers, simulatedEvents, Player, SCORING,
  DEFAULT_MY_SQUAD, DEFAULT_CAPTAIN, DEFAULT_VC,
  OPP_SQUAD_IDS, OPP_CAPTAIN_ID, OPP_VC_ID,
} from '../../data/mockData';

function initials(name: string) {
  return name.split(/[\s.]/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

export default function ResultScreen() {
  const { fixtureId, squadIds, captainId, vcId, myScore, oppScore, homeGoals, awayGoals } = useLocalSearchParams<{
    fixtureId: string; squadIds: string; captainId: string; vcId: string;
    myScore: string; oppScore: string; homeGoals: string; awayGoals: string;
  }>();
  const router  = useRouter();
  const fixture = fixtures.find((f) => f.id === fixtureId) ?? fixtures[0];
  const allPlayers = getPlayers(fixture);

  const myIds  = (squadIds ?? DEFAULT_MY_SQUAD).split(',').filter(Boolean);
  const capId  = captainId ?? DEFAULT_CAPTAIN;
  const vcIdStr = vcId ?? DEFAULT_VC;

  const mySquad  = myIds.map((id) => allPlayers.find((p) => p.id === id)).filter(Boolean) as Player[];
  const oppSquad = OPP_SQUAD_IDS.map((id) => allPlayers.find((p) => p.id === id)).filter(Boolean) as Player[];

  const myFinal  = parseInt(myScore ?? '0', 10);
  const oppFinal = parseInt(oppScore ?? '0', 10);
  const iWon     = myFinal >= oppFinal;
  const hGoals   = parseInt(homeGoals ?? '3', 10);
  const aGoals   = parseInt(awayGoals ?? '2', 10);

  // Compute per-player points from events (with captain multipliers)
  const rawPoints: Record<string, number> = {};
  for (const evt of simulatedEvents) {
    rawPoints[evt.playerId] = (rawPoints[evt.playerId] ?? 0) + evt.points;
  }
  function withMult(id: string, cId: string, vId: string): number {
    const raw = rawPoints[id] ?? 0;
    if (id === cId) return Math.round(raw * SCORING.captain);
    if (id === vId) return Math.round(raw * SCORING.viceCaptain);
    return raw;
  }

  const mySquadWithPts = mySquad.map((p) => ({
    player: p,
    pts: withMult(p.id, capId, vcIdStr),
    isCap: p.id === capId,
    isVC:  p.id === vcIdStr,
  })).sort((a, b) => b.pts - a.pts);

  // Animations
  const scaleAnim    = useRef(new Animated.Value(0.5)).current;
  const opacityAnim  = useRef(new Animated.Value(0)).current;
  const trophyAnim   = useRef(new Animated.Value(0)).current;
  const contentAnim  = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim,   { toValue: 1,   useNativeDriver: true, tension: 60, friction: 8 }),
        Animated.timing(opacityAnim, { toValue: 1,   duration: 400, useNativeDriver: true }),
        Animated.timing(contentAnim, { toValue: 0,   duration: 400, useNativeDriver: true }),
      ]),
      Animated.spring(trophyAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 4 }),
    ]).start();
  }, []);

  const MOCK_TX = '5xUt8nKf...Qp3wLm9r';

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <GlowBackground />
      {/* Header */}
      <View style={st.header}>
        <Text style={st.headerTitle}>Contest Results</Text>
        <TouchableOpacity style={st.shareBtn} activeOpacity={0.8}>
          <Ionicons name="share-social-outline" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={st.content}>

        {/* ── Rank reveal card ── */}
        <Animated.View style={[st.resultCard, { transform: [{ scale: scaleAnim }], opacity: opacityAnim }]}>
          <LinearGradient
            colors={iWon ? ['#1D4008', '#0D2A06'] : ['#2A1A08', '#1A0E04']}
            style={st.resultGrad}
          >
            {/* Rank */}
            <Animated.Text style={[st.rankNum, { transform: [{ scale: trophyAnim }], color: iWon ? colors.gold : colors.textMuted }]}>
              {iWon ? '#1' : '#2'}
            </Animated.Text>
            <Text style={[st.resultTitle, iWon && { color: colors.accent }]}>
              {iWon ? '🏆 You Won!' : '😤 So Close!'}
            </Text>
            <Text style={st.resultSub}>
              {iWon ? `You beat your opponent by ${myFinal - oppFinal} pts` : `Lost by ${oppFinal - myFinal} pts — better luck next time`}
            </Text>

            {/* Score comparison */}
            <View style={st.ptsCmp}>
              <View style={st.ptsCmpSide}>
                <Text style={st.ptsCmpLabel}>YOUR SCORE</Text>
                <Text style={[st.ptsCmpVal, iWon && { color: colors.accent }]}>{myFinal}</Text>
              </View>
              <View style={st.ptsCmpDivider}><Text style={st.ptsCmpSep}>vs</Text></View>
              <View style={[st.ptsCmpSide, { alignItems: 'flex-end' }]}>
                <Text style={st.ptsCmpLabel}>OPP SCORE</Text>
                <Text style={[st.ptsCmpVal, !iWon && { color: colors.red }]}>{oppFinal}</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View style={{ transform: [{ translateY: contentAnim }], opacity: opacityAnim }}>
          {/* Match score */}
          <View style={st.matchScore}>
            <View style={[st.teamScore, { alignItems: 'flex-start' }]}>
              <View style={[st.msTeamBadge, { backgroundColor: fixture.homeColor + '25', borderColor: fixture.homeColor }]}>
                <Text style={[st.msAbbr, { color: fixture.homeColor }]}>{fixture.homeAbbr}</Text>
              </View>
              <Text style={st.msTeamName}>{fixture.homeTeam}</Text>
            </View>
            <View style={st.msCenter}>
              <Text style={st.msScore}>{hGoals}  —  {aGoals}</Text>
              <Text style={st.msComp}>FINAL</Text>
            </View>
            <View style={[st.teamScore, { alignItems: 'flex-end' }]}>
              <View style={[st.msTeamBadge, { backgroundColor: fixture.awayColor + '25', borderColor: fixture.awayColor }]}>
                <Text style={[st.msAbbr, { color: fixture.awayColor }]}>{fixture.awayAbbr}</Text>
              </View>
              <Text style={[st.msTeamName, { textAlign: 'right' }]}>{fixture.awayTeam}</Text>
            </View>
          </View>

          {/* Payout card (if won) */}
          {iWon && (
            <View style={st.payoutCard}>
              <View style={st.payoutTop}>
                <Ionicons name="wallet-outline" size={22} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={st.payoutTitle}>Winnings Credited!</Text>
                  <Text style={st.payoutAmt}>◎ 0.10 SOL</Text>
                </View>
                <View style={st.payoutBadge}>
                  <Text style={st.payoutBadgeText}>PAID</Text>
                </View>
              </View>
              <View style={st.payoutTx}>
                <Text style={st.payoutTxLabel}>TX: {MOCK_TX}</Text>
                <Ionicons name="open-outline" size={14} color={colors.textMuted} />
              </View>
            </View>
          )}

          {/* My squad performance */}
          <View style={st.sectionHeader}>
            <Text style={st.sectionTitle}>MY SQUAD PERFORMANCE</Text>
            <Text style={st.sectionSub}>Sorted by points</Text>
          </View>

          <View style={st.squadTable}>
            <View style={st.squadTableHeader}>
              <Text style={st.tblLabel}>PLAYER</Text>
              <Text style={st.tblLabel}>FANTASY PTS</Text>
            </View>
            {mySquadWithPts.map(({ player, pts, isCap, isVC }) => (
              <View key={player.id} style={st.squadRow}>
                <View style={[st.sqAvatar, { backgroundColor: player.teamColor + '28' }]}>
                  <Image source={{ uri: player.photoUrl }} style={st.sqAvatarImg} resizeMode="cover" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.sqName} numberOfLines={1}>{player.shortName}</Text>
                  <Text style={st.sqSub}>
                    {player.teamAbbr}  ·  {player.position}
                    {isCap ? '  ·  Captain (2×)' : isVC ? '  ·  V.Captain (1.5×)' : ''}
                  </Text>
                </View>
                {isCap && <View style={st.capBadge}><Text style={st.capBadgeText}>C</Text></View>}
                {isVC  && <View style={[st.capBadge, { backgroundColor: colors.textMuted + '33' }]}><Text style={[st.capBadgeText, { color: colors.textMuted }]}>VC</Text></View>}
                <Text style={[st.sqPts, pts > 0 && { color: colors.accent }]}>{pts > 0 ? `+${pts}` : pts}</Text>
              </View>
            ))}
            <View style={st.squadTotal}>
              <Text style={st.sqTotalLabel}>TOTAL</Text>
              <Text style={[st.sqTotalVal, iWon && { color: colors.accent }]}>{myFinal} pts</Text>
            </View>
          </View>

          {/* Opponent squad (collapsed) */}
          <View style={[st.sectionHeader, { marginTop: spacing.lg }]}>
            <Text style={[st.sectionTitle, { color: colors.textMuted }]}>OPPONENT'S SQUAD</Text>
            <Text style={st.sectionSub}>{oppFinal} pts</Text>
          </View>
          <View style={st.squadTable}>
            {oppSquad.map((player) => {
              const raw = rawPoints[player.id] ?? 0;
              const mult = player.id === OPP_CAPTAIN_ID ? SCORING.captain : player.id === OPP_VC_ID ? SCORING.viceCaptain : 1;
              const pts  = Math.round(raw * mult);
              const isCap = player.id === OPP_CAPTAIN_ID;
              const isVC  = player.id === OPP_VC_ID;
              return (
                <View key={player.id} style={st.squadRow}>
                  <View style={[st.sqAvatar, { backgroundColor: player.teamColor + '28' }]}>
                    <Image source={{ uri: player.photoUrl }} style={st.sqAvatarImg} resizeMode="cover" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.sqName} numberOfLines={1}>{player.shortName}</Text>
                    <Text style={st.sqSub}>{player.teamAbbr}  ·  {player.position}{isCap ? '  ·  C' : isVC ? '  ·  VC' : ''}</Text>
                  </View>
                  {isCap && <View style={st.capBadge}><Text style={st.capBadgeText}>C</Text></View>}
                  {isVC  && <View style={[st.capBadge, { backgroundColor: colors.textMuted + '33' }]}><Text style={[st.capBadgeText, { color: colors.textMuted }]}>VC</Text></View>}
                  <Text style={[st.sqPts, pts > 0 && { color: colors.red + 'CC' }]}>{pts > 0 ? `+${pts}` : pts}</Text>
                </View>
              );
            })}
            <View style={st.squadTotal}>
              <Text style={st.sqTotalLabel}>TOTAL</Text>
              <Text style={[st.sqTotalVal, !iWon && { color: colors.red }]}>{oppFinal} pts</Text>
            </View>
          </View>

          <View style={{ height: 24 }} />
        </Animated.View>
      </ScrollView>

      {/* CTAs */}
      <View style={st.footer}>
        <TouchableOpacity
          style={[st.primaryBtn, shadow.accent]}
          onPress={() => router.replace('/')}
          activeOpacity={0.87}
        >
          <LinearGradient colors={[colors.accent, '#4A3DC4']} style={st.primaryGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Text style={st.primaryText}>PLAY NEXT MATCH</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.accentText} />
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={st.secondaryBtn}
          onPress={() => router.replace({ pathname: '/duel/draft', params: { fixtureId } })}
          activeOpacity={0.8}
        >
          <Ionicons name="refresh-outline" size={16} color={colors.textSecondary} />
          <Text style={st.secondaryText}>REMATCH</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: colors.bg },
  header:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  shareBtn:    { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  content: { padding: spacing.lg, paddingTop: spacing.md },

  resultCard:  { borderRadius: radius.xl, overflow: 'hidden', marginBottom: spacing.lg, ...shadow.md },
  resultGrad:  { padding: spacing.xl, alignItems: 'center', gap: spacing.sm },
  rankNum:     { fontSize: 64, fontWeight: '900', lineHeight: 72 },
  resultTitle: { fontSize: 24, fontWeight: '900', color: colors.textPrimary },
  resultSub:   { fontSize: 13, color: colors.textSecondary, textAlign: 'center', lineHeight: 18 },
  ptsCmp:      { flexDirection: 'row', alignItems: 'flex-end', marginTop: spacing.md, width: '100%' },
  ptsCmpSide:  { flex: 1 },
  ptsCmpLabel: { fontSize: 9, fontWeight: '900', color: colors.textMuted, letterSpacing: 1.5, marginBottom: 3 },
  ptsCmpVal:   { fontSize: 36, fontWeight: '900', color: colors.textPrimary },
  ptsCmpDivider: { paddingHorizontal: spacing.md, paddingBottom: 6 },
  ptsCmpSep:   { fontSize: 14, color: colors.textMuted, fontWeight: '600' },

  matchScore:  { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border },
  teamScore:   { flex: 1, gap: 6 },
  msTeamBadge: { width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  msAbbr:      { fontSize: 14, fontWeight: '900' },
  msTeamName:  { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  msCenter:    { alignItems: 'center', paddingHorizontal: spacing.md },
  msScore:     { fontSize: 26, fontWeight: '900', color: colors.textPrimary },
  msComp:      { fontSize: 9, fontWeight: '900', color: colors.textMuted, letterSpacing: 1.5, marginTop: 2 },

  payoutCard:  { backgroundColor: colors.accent + '14', borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.accent + '44' },
  payoutTop:   { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  payoutTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 2 },
  payoutAmt:   { fontSize: 22, fontWeight: '900', color: colors.accent },
  payoutBadge: { backgroundColor: colors.accent, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm },
  payoutBadgeText: { fontSize: 10, fontWeight: '900', color: colors.accentText, letterSpacing: 1 },
  payoutTx:    { flexDirection: 'row', alignItems: 'center', gap: 6 },
  payoutTxLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle:  { fontSize: 10, fontWeight: '900', color: colors.textMuted, letterSpacing: 1.5 },
  sectionSub:    { fontSize: 11, color: colors.textMuted },

  squadTable:  { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  squadTableHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: 10, backgroundColor: colors.surfaceHigh, borderBottomWidth: 1, borderBottomColor: colors.border },
  tblLabel:    { fontSize: 10, fontWeight: '900', color: colors.textMuted, letterSpacing: 1 },
  squadRow:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 10, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  sqAvatar:    { width: 36, height: 36, borderRadius: 18, overflow: 'hidden', flexShrink: 0 },
  sqAvatarImg: { width: '100%', height: '100%' },
  sqAvatarText:{ fontSize: 12, fontWeight: '900' },
  sqName:      { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  sqSub:       { fontSize: 10, color: colors.textMuted, marginTop: 1 },
  capBadge:    { backgroundColor: colors.gold + '33', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, flexShrink: 0 },
  capBadgeText:{ fontSize: 9, fontWeight: '900', color: colors.gold, letterSpacing: 0.5 },
  sqPts:       { fontSize: 16, fontWeight: '900', color: colors.textMuted, minWidth: 40, textAlign: 'right' },
  squadTotal:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 12, backgroundColor: colors.surfaceMid },
  sqTotalLabel:{ fontSize: 10, fontWeight: '900', color: colors.textMuted, letterSpacing: 1.5 },
  sqTotalVal:  { fontSize: 18, fontWeight: '900', color: colors.textPrimary },

  footer:       { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  primaryBtn:   { borderRadius: radius.xl, overflow: 'hidden' },
  primaryGrad:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  primaryText:  { fontSize: 16, fontWeight: '900', color: colors.accentText },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.xl, paddingVertical: 14, borderWidth: 1, borderColor: colors.border },
  secondaryText:{ fontSize: 14, fontWeight: '800', color: colors.textSecondary },
});
