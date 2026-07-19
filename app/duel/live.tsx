import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Animated,
  TextInput, KeyboardAvoidingView, Platform, Dimensions, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import GlowBackground from '../../components/GlowBackground';
import {
  fixtures, getPlayers, simulatedEvents, mockChatMessages,
  Player, MatchEvent, ChatMessage,
  DEFAULT_MY_SQUAD, DEFAULT_CAPTAIN, DEFAULT_VC,
  OPP_SQUAD_IDS, OPP_CAPTAIN_ID, OPP_VC_ID, SCORING,
} from '../../data/mockData';
import {
  fetchLiveScores, fetchScoreSnapshot,
  extractScore, isLive as txIsLive, gameStateLabel,
} from '../../services/txodds';

const { width } = Dimensions.get('window');

const EVENT_CFG: Record<MatchEvent['type'], { emoji: string; color: string }> = {
  goal:        { emoji: '⚽', color: '#6B5CF8' },
  penalty:     { emoji: '⚽', color: '#6B5CF8' },
  assist:      { emoji: '🎯', color: '#4A9EFF' },
  save:        { emoji: '🧤', color: '#4A9EFF' },
  key_pass:    { emoji: '🔑', color: '#FFB800' },
  card_yellow: { emoji: '🟨', color: '#FFD600' },
  card_red:    { emoji: '🟥', color: '#FF3333' },
};

// ─── Isolated: pulsing live dot (native driver) ───────────────────────────────
function LiveDot({ color = colors.red }: { color?: string }) {
  const anim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(anim, { toValue: 0.2, duration: 700, useNativeDriver: true }),
      Animated.timing(anim, { toValue: 1,   duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: color, opacity: anim }} />;
}

// ─── Isolated: momentum bar (JS driver for width) ─────────────────────────────
function MomentumBar({ myScore, oppScore }: { myScore: number; oppScore: number }) {
  const total = myScore + oppScore || 1;
  const pct   = (myScore / total) * 100;
  const wAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.spring(wAnim, { toValue: pct, useNativeDriver: false, tension: 40, friction: 7 }).start();
  }, [pct]);

  const diff = myScore - oppScore;
  const txt  = diff === 0 ? 'Level' : diff > 0 ? `Leading by ${diff} pts` : `Trailing by ${Math.abs(diff)} pts`;

  return (
    <View style={mbSt.wrap}>
      <View style={mbSt.track}>
        <Animated.View style={[mbSt.fill, { width: wAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]} />
      </View>
      <Text style={[mbSt.txt, { color: diff > 0 ? colors.accent : diff < 0 ? colors.red : colors.textMuted }]}>{txt}</Text>
    </View>
  );
}
const mbSt = StyleSheet.create({
  wrap:  { paddingHorizontal: spacing.lg, marginTop: 6 },
  track: { height: 4, backgroundColor: colors.red + '40', borderRadius: 2, overflow: 'hidden' },
  fill:  { height: '100%', backgroundColor: colors.accent, borderRadius: 2 },
  txt:   { fontSize: 11, fontWeight: '700', textAlign: 'center', marginTop: 5 },
});

// ─── Pitch slot for live screen ───────────────────────────────────────────────
function LivePitchSlot({ player, pts, isCap, isVC }: { player?: Player; pts: number; isCap?: boolean; isVC?: boolean }) {
  const [glow, setGlow] = useState(false);
  const prevPts = useRef(pts);

  useEffect(() => {
    if (pts !== prevPts.current) {
      setGlow(true);
      const t = setTimeout(() => setGlow(false), 1000);
      prevPts.current = pts;
      return () => clearTimeout(t);
    }
  }, [pts]);

  if (!player) {
    return <View style={lpSt.empty} />;
  }
  return (
    <View style={[lpSt.slot, glow && { borderColor: colors.accent + '80' }]}>
      <View style={[lpSt.avatar, { backgroundColor: player.teamColor + '35', borderColor: glow ? colors.accent : player.teamColor + '70' }]}>
        <Image source={{ uri: player.photoUrl }} style={lpSt.photo} resizeMode="cover" />
        {isCap && <View style={lpSt.capDot}><Text style={lpSt.capDotText}>C</Text></View>}
        {isVC  && <View style={[lpSt.capDot, { backgroundColor: colors.textMuted as any }]}><Text style={lpSt.capDotText}>V</Text></View>}
      </View>
      <Text style={lpSt.name} numberOfLines={1}>{player.shortName.split(' ').pop()?.slice(0, 7)}</Text>
      <Text style={[lpSt.pts, pts > 0 && { color: colors.accent }]}>{pts > 0 ? `+${pts}` : '0'}</Text>
    </View>
  );
}
const lpSt = StyleSheet.create({
  empty:      { width: 52, height: 68, marginHorizontal: 3 },
  slot:       { width: 52, alignItems: 'center', marginHorizontal: 3, borderRadius: 6, borderWidth: 1, borderColor: 'transparent', paddingVertical: 2 },
  avatar:     { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, marginBottom: 2, overflow: 'hidden' },
  photo:      { width: '100%', height: '100%' },
  capDot:     { position: 'absolute', top: -3, right: -3, width: 15, height: 15, borderRadius: 8, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.bg },
  capDotText: { fontSize: 7, fontWeight: '900', color: '#000' },
  name:       { fontSize: 8, fontWeight: '800', color: '#fff', textAlign: 'center', width: 50 },
  pts:        { fontSize: 9, fontWeight: '900', color: 'rgba(255,255,255,0.5)', marginTop: 1 },
});

// ─── Live pitch view ──────────────────────────────────────────────────────────
function LivePitch({ squad, captainId, vcId, pts }: { squad: Player[]; captainId: string; vcId: string; pts: Record<string, number> }) {
  const by = (pos: Player['position']) => squad.filter((p) => p.position === pos);
  const rows = [
    { pos: 'FWD' as const, players: by('FWD'), slots: Math.max(1, by('FWD').length) },
    { pos: 'MID' as const, players: by('MID'), slots: Math.max(3, by('MID').length) },
    { pos: 'DEF' as const, players: by('DEF'), slots: Math.max(3, by('DEF').length) },
    { pos: 'GK'  as const, players: by('GK'),  slots: 1 },
  ];

  return (
    <LinearGradient colors={['#0D1A3B', '#08122E', '#0D1A3B']} style={lpitSt.pitch} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}>
      <View style={lpitSt.centerLine} />
      {rows.map(({ pos, players, slots }) => (
        <View key={pos} style={lpitSt.row}>
          <Text style={lpitSt.posLabel}>{pos}</Text>
          <View style={lpitSt.slots}>
            {Array.from({ length: slots }).map((_, i) => {
              const p = players[i];
              return (
                <LivePitchSlot
                  key={i}
                  player={p}
                  pts={p ? (pts[p.id] ?? 0) : 0}
                  isCap={p?.id === captainId}
                  isVC={p?.id === vcId}
                />
              );
            })}
          </View>
        </View>
      ))}
    </LinearGradient>
  );
}
const lpitSt = StyleSheet.create({
  pitch:      { marginHorizontal: spacing.lg, borderRadius: radius.lg, overflow: 'hidden', height: 270, justifyContent: 'space-evenly', paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  centerLine: { position: 'absolute', top: 135, left: 20, right: 20, height: 1, backgroundColor: 'rgba(255,255,255,0.1)' },
  row:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  posLabel:   { fontSize: 9, fontWeight: '900', color: 'rgba(255,255,255,0.3)', letterSpacing: 1, width: 26 },
  slots:      { flex: 1, flexDirection: 'row', justifyContent: 'center' },
});

// ─── Feed card ────────────────────────────────────────────────────────────────
function FeedCard({ evt }: { evt: MatchEvent }) {
  const cfg     = EVENT_CFG[evt.type];
  const slideAnim = useRef(new Animated.Value(-20)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.timing(fadeAnim,  { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={[fcSt.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={[fcSt.icon, { backgroundColor: cfg.color + '18' }]}>
        <Text style={{ fontSize: 22 }}>{cfg.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={fcSt.desc} numberOfLines={2}>{evt.description}</Text>
        <Text style={fcSt.min}>{evt.minute}'</Text>
      </View>
      <View style={[fcSt.pts, { backgroundColor: cfg.color + '18', borderColor: cfg.color + '44' }]}>
        <Text style={[fcSt.ptsText, { color: cfg.color }]}>{evt.points > 0 ? '+' : ''}{evt.points}</Text>
      </View>
    </Animated.View>
  );
}
const fcSt = StyleSheet.create({
  card:    { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  icon:    { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  desc:    { fontSize: 13, fontWeight: '600', color: colors.textPrimary, lineHeight: 18 },
  min:     { fontSize: 10, color: colors.textMuted, marginTop: 3 },
  pts:     { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', flexShrink: 0, minWidth: 42 },
  ptsText: { fontSize: 15, fontWeight: '900' },
});

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function LiveScreen() {
  const { fixtureId, squadIds, captainId, vcId, txFixtureId: txFixtureIdParam } = useLocalSearchParams<{
    fixtureId: string; squadIds: string; captainId: string; vcId: string; txFixtureId?: string;
  }>();
  const router  = useRouter();
  const fixture = fixtures.find((f) => f.id === fixtureId) ?? fixtures[0];
  const allPlayers = getPlayers(fixture);

  const myIds    = (squadIds ?? DEFAULT_MY_SQUAD).split(',').filter(Boolean);
  const capId    = captainId ?? DEFAULT_CAPTAIN;
  const vcIdStr  = vcId ?? DEFAULT_VC;

  // Parse optional TxOdds fixture ID for real data
  const txFixtureId = txFixtureIdParam ? parseInt(txFixtureIdParam, 10) : null;

  const mySquad  = myIds.map((id) => allPlayers.find((p) => p.id === id)).filter(Boolean) as Player[];
  const oppSquad = OPP_SQUAD_IDS.map((id) => allPlayers.find((p) => p.id === id)).filter(Boolean) as Player[];

  const [minute,   setMinute]   = useState(1);
  const [events,   setEvents]   = useState<MatchEvent[]>([]);
  const [myRaw,    setMyRaw]    = useState<Record<string, number>>({});
  const [oppRaw,   setOppRaw]   = useState<Record<string, number>>({});
  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [lastPulse, setLastPulse] = useState<string | null>(null);
  const [chatMsgs, setChatMsgs] = useState<ChatMessage[]>([mockChatMessages[0]]);
  const [chatInput, setChatInput] = useState('');
  const [activeTab, setActiveTab] = useState<'team' | 'feed' | 'chat'>('team');

  // Real-data state (populated when txFixtureId is present)
  const [realGameState, setRealGameState] = useState<number | null>(null);
  const [usingRealData, setUsingRealData] = useState(false);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Real score polling via TxOdds (when txFixtureId is present) ──────────────
  useEffect(() => {
    if (!txFixtureId || isNaN(txFixtureId)) return;

    async function applyScores(scores: import('../../services/txodds').TxScore[]) {
      if (scores.length === 0) return;
      // Use the most recent score entry (last in array)
      const latest = scores[scores.length - 1];
      const { home, away } = extractScore(latest);
      setHomeGoals(home);
      setAwayGoals(away);
      setRealGameState(latest.gameState);
      setUsingRealData(true);
    }

    // Initial snapshot
    fetchScoreSnapshot(txFixtureId).then(applyScores).catch((err) => {
      console.warn('[TxOdds] fetchScoreSnapshot error:', err);
    });

    // Poll for live updates every 30 seconds
    pollIntervalRef.current = setInterval(() => {
      fetchLiveScores(txFixtureId).then(applyScores).catch((err) => {
        console.warn('[TxOdds] fetchLiveScores error:', err);
      });
    }, 30_000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [txFixtureId]);

  // Apply captain/VC multipliers
  function withMultiplier(raw: Record<string, number>, cId: string, vId: string): Record<string, number> {
    const result: Record<string, number> = {};
    for (const [id, pts] of Object.entries(raw)) {
      if (id === cId)     result[id] = Math.round(pts * SCORING.captain);
      else if (id === vId) result[id] = Math.round(pts * SCORING.viceCaptain);
      else                 result[id] = pts;
    }
    return result;
  }

  const myPts  = withMultiplier(myRaw,  capId, vcIdStr);
  const oppPts = withMultiplier(oppRaw, OPP_CAPTAIN_ID, OPP_VC_ID);

  const myTotal  = Object.values(myPts).reduce((a, b) => a + b, 0);
  const oppTotal = Object.values(oppPts).reduce((a, b) => a + b, 0);
  const isWinning = myTotal >= oppTotal;

  const scoreAnim = useRef(new Animated.Value(1)).current;

  // Match timer
  useEffect(() => {
    if (minute >= 90) {
      setTimeout(() => {
        router.replace({
          pathname: '/duel/result',
          params: {
            fixtureId,
            squadIds:  myIds.join(','),
            captainId: capId,
            vcId:      vcIdStr,
            myScore:   myTotal,
            oppScore:  oppTotal,
            homeGoals,
            awayGoals,
          },
        });
      }, 2500);
      return;
    }
    const t = setTimeout(() => setMinute((m) => m + 1), 700);
    return () => clearTimeout(t);
  }, [minute]);

  // Process events
  useEffect(() => {
    const evts = simulatedEvents.filter((e) => e.minute === minute);
    for (const evt of evts) {
      setEvents((prev) => [evt, ...prev]);
      setLastPulse(evt.playerId);
      setTimeout(() => setLastPulse(null), 1200);

      Animated.sequence([
        Animated.timing(scoreAnim, { toValue: 1.1, duration: 120, useNativeDriver: true }),
        Animated.timing(scoreAnim, { toValue: 1,   duration: 220, useNativeDriver: true }),
      ]).start();

      // Real match score
      if (evt.type === 'goal' || evt.type === 'penalty') {
        const player = allPlayers.find((p) => p.id === evt.playerId);
        if (player?.teamAbbr === fixture.homeAbbr) setHomeGoals((g) => g + 1);
        else setAwayGoals((g) => g + 1);
      }

      // Fantasy points — raw (before multipliers)
      if (myIds.includes(evt.playerId)) {
        setMyRaw((prev) => ({ ...prev, [evt.playerId]: (prev[evt.playerId] ?? 0) + evt.points }));
      }
      if (OPP_SQUAD_IDS.includes(evt.playerId)) {
        setOppRaw((prev) => ({ ...prev, [evt.playerId]: (prev[evt.playerId] ?? 0) + evt.points }));
      }

      // Chat messages timed to events
      const hourMin = `${18 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
      const chatIdx = mockChatMessages.findIndex((m) => m.time === hourMin);
      if (chatIdx > -1) setChatMsgs((prev) => [...prev, mockChatMessages[chatIdx]]);
    }
  }, [minute]);

  function sendChat() {
    if (!chatInput.trim()) return;
    setChatMsgs((prev) => [...prev, { id: `u${Date.now()}`, sender: 'me', text: chatInput.trim(), time: `${minute}'` }]);
    setChatInput('');
  }

  const tabs = [
    { key: 'team' as const, icon: 'football-outline',   label: 'My Team' },
    { key: 'feed' as const, icon: 'radio-outline',      label: 'Live Feed' },
    { key: 'chat' as const, icon: 'chatbubble-outline', label: 'Chat' },
  ];

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <GlowBackground />
      <KeyboardAvoidingView style={st.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        {/* ── Real match score bar ── */}
        <View style={st.scoreBar}>
          <View style={st.scoreBarTeam}>
            <View style={[st.scoreBarDot, { backgroundColor: fixture.homeColor }]} />
            <Text style={st.scoreBarAbbr}>{fixture.homeAbbr}</Text>
          </View>
          <View style={st.scoreBarCenter}>
            <Text style={st.scoreBarGoals}>{homeGoals}</Text>
            <View style={st.scoreBarLive}>
              {usingRealData && realGameState !== null && txIsLive(realGameState) && <LiveDot />}
              {!usingRealData && <LiveDot />}
              <Text style={st.scoreBarMin}>
                {usingRealData && realGameState !== null
                  ? gameStateLabel(realGameState) || `${minute}'`
                  : `${minute}'`}
              </Text>
            </View>
            <Text style={st.scoreBarGoals}>{awayGoals}</Text>
          </View>
          <View style={[st.scoreBarTeam, { justifyContent: 'flex-end' }]}>
            <Text style={st.scoreBarAbbr}>{fixture.awayAbbr}</Text>
            <View style={[st.scoreBarDot, { backgroundColor: fixture.awayColor }]} />
          </View>
        </View>

        {/* ── Fantasy points hero ── */}
        <LinearGradient colors={['#1A1040', '#0D0828', colors.bg]} style={st.hero}>
          <View style={st.heroContent}>
            <View style={st.heroSide}>
              <Text style={st.heroWho}>YOUR SQUAD</Text>
              <Animated.Text style={[st.heroPts, isWinning && { color: colors.accent }, { transform: [{ scale: scoreAnim }] }]}>
                {myTotal}
              </Animated.Text>
            </View>
            <View style={st.heroMid}>
              <View style={[st.rankBadge, isWinning && { backgroundColor: colors.accent + '18', borderColor: colors.accent + '60' }]}>
                <Text style={[st.rankText, isWinning && { color: colors.accent }]}>
                  {isWinning ? '🏆 RANK #1' : 'RANK #2'}
                </Text>
              </View>
              <Text style={st.heroSep}>:</Text>
            </View>
            <View style={[st.heroSide, { alignItems: 'flex-end' }]}>
              <Text style={st.heroWho}>OPP SQUAD</Text>
              <Text style={[st.heroPts, !isWinning && myTotal !== oppTotal && { color: colors.red }]}>{oppTotal}</Text>
            </View>
          </View>
          <MomentumBar myScore={myTotal} oppScore={oppTotal} />
        </LinearGradient>

        {/* ── Tab bar ── */}
        <View style={st.tabBar}>
          {tabs.map((tab) => (
            <TouchableOpacity key={tab.key} style={[st.tabItem, activeTab === tab.key && st.tabItemActive]} onPress={() => setActiveTab(tab.key)} activeOpacity={0.75}>
              <Ionicons name={tab.icon as any} size={15} color={activeTab === tab.key ? colors.accent : colors.textMuted} />
              <Text style={[st.tabLabel, activeTab === tab.key && { color: colors.accent }]}>{tab.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── My Team tab ── */}
        {activeTab === 'team' && (
          <ScrollView style={st.flex} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.xl, paddingTop: spacing.sm }}>
            <LivePitch squad={mySquad} captainId={capId} vcId={vcIdStr} pts={myPts} />

            {/* Player points table */}
            <View style={st.ptsTable}>
              <View style={st.ptsHeader}>
                <Text style={st.ptsHeaderText}>PLAYER</Text>
                <Text style={st.ptsHeaderText}>FANTASY PTS</Text>
              </View>
              {mySquad.map((p) => {
                const rawP = myRaw[p.id] ?? 0;
                const finalP = myPts[p.id] ?? 0;
                const isCap = p.id === capId;
                const isVC  = p.id === vcIdStr;
                return (
                  <View key={p.id} style={st.ptsRow}>
                    <View style={[st.ptsAvatar, { backgroundColor: p.teamColor + '28' }]}>
                      <Text style={[st.ptsAvatarText, { color: p.teamColor }]}>
                        {p.shortName.split(/[\s.]/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={st.ptsName} numberOfLines={1}>{p.shortName}</Text>
                      <Text style={st.ptsSub}>{p.teamAbbr}  ·  {p.position}{isCap ? '  ·  C (2×)' : isVC ? '  ·  VC (1.5×)' : ''}</Text>
                    </View>
                    <Text style={[st.ptsFinal, finalP > 0 && { color: colors.accent }]}>
                      {finalP > 0 ? `+${finalP}` : finalP}
                    </Text>
                  </View>
                );
              })}
              <View style={st.ptsTotal}>
                <Text style={st.ptsTotalLabel}>TOTAL</Text>
                <Text style={[st.ptsTotalVal, isWinning && { color: colors.accent }]}>{myTotal} pts</Text>
              </View>
            </View>
          </ScrollView>
        )}

        {/* ── Live Feed tab ── */}
        {activeTab === 'feed' && (
          <ScrollView style={st.flex} contentContainerStyle={st.feedContent} showsVerticalScrollIndicator={false}>
            {events.length === 0 ? (
              <View style={st.empty}>
                <Ionicons name="radio-outline" size={40} color={colors.textMuted} />
                <Text style={st.emptyTitle}>Match underway</Text>
                <Text style={st.emptySub}>Events appear here in real-time</Text>
              </View>
            ) : (
              events.map((evt) => <FeedCard key={evt.id} evt={evt} />)
            )}
          </ScrollView>
        )}

        {/* ── Chat tab ── */}
        {activeTab === 'chat' && (
          <View style={st.flex}>
            <ScrollView style={st.flex} contentContainerStyle={st.feedContent} showsVerticalScrollIndicator={false}>
              {chatMsgs.map((msg) => (
                <View key={msg.id} style={[st.bubble, msg.sender === 'me' && st.bubbleMe]}>
                  {msg.sender !== 'me' && <Text style={st.bubbleSender}>Opponent</Text>}
                  <Text style={[st.bubbleText, msg.sender === 'me' && st.bubbleTextMe]}>{msg.text}</Text>
                  <Text style={st.bubbleTime}>{msg.time}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={st.chatRow}>
              <TextInput
                style={st.chatInput}
                value={chatInput}
                onChangeText={setChatInput}
                placeholder="Trash talk…"
                placeholderTextColor={colors.textMuted}
                returnKeyType="send"
                onSubmitEditing={sendChat}
              />
              <TouchableOpacity style={st.sendBtn} onPress={sendChat} activeOpacity={0.85}>
                <Ionicons name="send" size={16} color={colors.accentText} />
              </TouchableOpacity>
            </View>
          </View>
        )}

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: colors.bg },
  flex:     { flex: 1 },

  scoreBar:       { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  scoreBarTeam:   { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  scoreBarDot:    { width: 8, height: 8, borderRadius: 4 },
  scoreBarAbbr:   { fontSize: 13, fontWeight: '900', color: colors.textSecondary },
  scoreBarCenter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  scoreBarGoals:  { fontSize: 22, fontWeight: '900', color: colors.textPrimary, minWidth: 20, textAlign: 'center' },
  scoreBarLive:   { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.red + '18', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, borderWidth: 1, borderColor: colors.red + '44' },
  scoreBarMin:    { fontSize: 11, fontWeight: '900', color: colors.red },

  hero:        { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg },
  heroContent: { flexDirection: 'row', alignItems: 'flex-end' },
  heroSide:    { flex: 1 },
  heroWho:     { fontSize: 9, fontWeight: '900', color: colors.textMuted, letterSpacing: 2, marginBottom: 2 },
  heroPts:     { fontSize: 52, fontWeight: '900', color: colors.textPrimary, lineHeight: 56 },
  heroSep:     { fontSize: 24, color: colors.textMuted, fontWeight: '300', paddingBottom: 6 },
  heroMid:     { alignItems: 'center', paddingHorizontal: spacing.md, paddingBottom: 4, gap: 6 },
  rankBadge:   { backgroundColor: colors.surfaceHigh, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  rankText:    { fontSize: 10, fontWeight: '900', color: colors.textMuted, letterSpacing: 0.5 },

  tabBar:      { flexDirection: 'row', backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  tabItem:     { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 11, marginBottom: -1 },
  tabItemActive: { borderBottomWidth: 2, borderBottomColor: colors.accent },
  tabLabel:    { fontSize: 12, fontWeight: '700', color: colors.textMuted },

  ptsTable:    { marginTop: spacing.md, marginHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  ptsHeader:   { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: 10, backgroundColor: colors.surfaceHigh, borderBottomWidth: 1, borderBottomColor: colors.border },
  ptsHeaderText: { fontSize: 10, fontWeight: '900', color: colors.textMuted, letterSpacing: 1 },
  ptsRow:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 10, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  ptsAvatar:   { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  ptsAvatarText: { fontSize: 12, fontWeight: '900' },
  ptsName:     { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  ptsSub:      { fontSize: 10, color: colors.textMuted, marginTop: 1 },
  ptsFinal:    { fontSize: 16, fontWeight: '900', color: colors.textMuted, minWidth: 44, textAlign: 'right' },
  ptsTotal:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 12, backgroundColor: colors.surfaceMid },
  ptsTotalLabel: { fontSize: 10, fontWeight: '900', color: colors.textMuted, letterSpacing: 1.5 },
  ptsTotalVal: { fontSize: 18, fontWeight: '900', color: colors.textPrimary },

  feedContent: { padding: spacing.md, paddingBottom: spacing.xl },
  empty:       { alignItems: 'center', paddingTop: 60, gap: spacing.sm },
  emptyTitle:  { fontSize: 16, fontWeight: '700', color: colors.textSecondary },
  emptySub:    { fontSize: 13, color: colors.textMuted },

  bubble:       { backgroundColor: colors.surface, padding: 12, paddingHorizontal: spacing.md, borderRadius: radius.lg, borderBottomLeftRadius: 4, marginBottom: spacing.sm, maxWidth: '78%', alignSelf: 'flex-start', borderWidth: 1, borderColor: colors.border },
  bubbleMe:     { backgroundColor: colors.accent + '18', alignSelf: 'flex-end', borderColor: colors.accent + '40', borderBottomLeftRadius: radius.lg, borderBottomRightRadius: 4 },
  bubbleSender: { fontSize: 10, color: colors.textMuted, fontWeight: '700', marginBottom: 3 },
  bubbleText:   { fontSize: 14, color: colors.textPrimary, lineHeight: 19 },
  bubbleTextMe: { color: colors.accent },
  bubbleTime:   { fontSize: 10, color: colors.textMuted, marginTop: 4, textAlign: 'right' },

  chatRow:      { flexDirection: 'row', padding: spacing.md, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  chatInput:    { flex: 1, backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing.lg, paddingVertical: 12, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.border },
  sendBtn:      { backgroundColor: colors.accent, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
