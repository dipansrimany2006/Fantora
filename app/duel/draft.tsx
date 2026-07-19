import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Animated,
  Alert, FlatList, Dimensions, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, shadow } from '../../constants/theme';
import { fixtures, getPlayers, Player, TEAM_RULES, DEFAULT_MY_SQUAD, DEFAULT_CAPTAIN, DEFAULT_VC } from '../../data/mockData';
import GlowBackground from '../../components/GlowBackground';

const { width } = Dimensions.get('window');
const BUDGET = TEAM_RULES.budget;

const POS_COLOR: Record<Player['position'], string> = {
  GK: '#FFD600', DEF: '#4A9EFF', MID: '#6B5CF8', FWD: '#FF4444',
};

type PosFilter = 'ALL' | Player['position'];
type SortKey   = 'pts' | 'cost' | 'sel';
type Step      = 'select' | 'captain' | 'vc' | 'preview';

function initials(name: string) {
  return name.split(/[\s.]/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

// ─── Animated budget bar (JS driver — isolated) ──────────────────────────────
function BudgetBar({ spent, budget }: { spent: number; budget: number }) {
  const widthAnim = useRef(new Animated.Value(0)).current;
  const pct = (spent / budget) * 100;
  const isLow = (budget - spent) < 10;

  useEffect(() => {
    Animated.spring(widthAnim, { toValue: pct, useNativeDriver: false, tension: 60, friction: 8 }).start();
  }, [pct]);

  return (
    <View style={bbSt.wrap}>
      <View style={bbSt.track}>
        <Animated.View style={[bbSt.fill, { width: widthAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), backgroundColor: isLow ? colors.red : colors.accent }]} />
      </View>
    </View>
  );
}
const bbSt = StyleSheet.create({
  wrap:  { marginHorizontal: spacing.lg, marginTop: 6 },
  track: { height: 3, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  fill:  { height: '100%', borderRadius: 2 },
});

// ─── Football pitch view ──────────────────────────────────────────────────────
function PitchSlot({
  player, captainId, vcId, onPress, isLive, livePoints,
}: {
  player?: Player; captainId?: string; vcId?: string;
  onPress?: () => void; isLive?: boolean; livePoints?: number;
}) {
  const isEmpty = !player;

  if (isEmpty) {
    return (
      <View style={pitchSt.emptySlot}>
        <Ionicons name="add" size={18} color="rgba(255,255,255,0.3)" />
      </View>
    );
  }

  const ini  = initials(player.shortName);
  const isCap = captainId === player.id;
  const isVC  = vcId === player.id;
  const pts   = livePoints ?? 0;

  return (
    <TouchableOpacity style={pitchSt.filledSlot} onPress={onPress} activeOpacity={0.8}>
      <View style={[pitchSt.avatar, { backgroundColor: player.teamColor + '35', borderColor: player.teamColor + '80' }]}>
        <Image source={{ uri: player.photoUrl }} style={pitchSt.photo} resizeMode="cover" />
        {isCap && <View style={pitchSt.capBadge}><Text style={pitchSt.capText}>C</Text></View>}
        {isVC  && <View style={[pitchSt.capBadge, pitchSt.vcBadge]}><Text style={pitchSt.capText}>V</Text></View>}
      </View>
      <Text style={pitchSt.playerName} numberOfLines={1}>
        {player.shortName.split(' ').pop()?.slice(0, 7)}
      </Text>
      {isLive ? (
        <Text style={[pitchSt.ptsLabel, pts > 0 && { color: colors.accent }]}>{pts > 0 ? `+${pts}` : '0'} pts</Text>
      ) : (
        <Text style={pitchSt.costLabel}>{player.cost}cr</Text>
      )}
    </TouchableOpacity>
  );
}
const pitchSt = StyleSheet.create({
  emptySlot:  { width: 54, height: 68, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', marginHorizontal: 4 },
  filledSlot: { width: 54, alignItems: 'center', marginHorizontal: 4 },
  avatar:     { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, marginBottom: 3, overflow: 'hidden' },
  photo:      { width: '100%', height: '100%', borderRadius: 22 },
  playerName: { fontSize: 9, fontWeight: '800', color: '#fff', textAlign: 'center', width: 52 },
  costLabel:  { fontSize: 9, color: 'rgba(255,255,255,0.5)', fontWeight: '600', marginTop: 1 },
  ptsLabel:   { fontSize: 10, color: 'rgba(255,255,255,0.6)', fontWeight: '800', marginTop: 1 },
  capBadge:   { position: 'absolute', top: -3, right: -3, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.bg },
  vcBadge:    { backgroundColor: colors.textSecondary as any },
  capText:    { fontSize: 8, fontWeight: '900', color: '#000' },
});

interface PitchViewProps {
  squad: Player[];
  captainId?: string;
  vcId?: string;
  onRemove?: (id: string) => void;
  isLive?: boolean;
  livePoints?: Record<string, number>;
}

function PitchView({ squad, captainId, vcId, onRemove, isLive, livePoints }: PitchViewProps) {
  const byPos = (pos: Player['position']) => squad.filter((p) => p.position === pos);

  const fwd = byPos('FWD');
  const mid = byPos('MID');
  const def = byPos('DEF');
  const gk  = byPos('GK');

  const fwdSlots = Math.max(1, fwd.length);
  const midSlots = Math.max(3, mid.length);
  const defSlots = Math.max(3, def.length);

  function renderRow(players: Player[], totalSlots: number, pos: Player['position']) {
    return (
      <View style={pSt.row}>
        <Text style={pSt.rowLabel}>{pos}</Text>
        <View style={pSt.rowSlots}>
          {Array.from({ length: totalSlots }).map((_, i) => (
            <PitchSlot
              key={i}
              player={players[i]}
              captainId={captainId}
              vcId={vcId}
              onPress={players[i] && onRemove ? () => onRemove!(players[i].id) : undefined}
              isLive={isLive}
              livePoints={players[i] && livePoints ? livePoints[players[i].id] : undefined}
            />
          ))}
        </View>
      </View>
    );
  }

  return (
    <LinearGradient colors={['#0D1A3B', '#08122E', '#0D1A3B']} style={pSt.pitch} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}>
      {/* Pitch markings */}
      <View style={pSt.centerLine} />
      <View style={pSt.centerCircle} />
      <View style={pSt.topGoal} />
      <View style={pSt.bottomGoal} />

      {renderRow(fwd, fwdSlots, 'FWD')}
      {renderRow(mid, midSlots, 'MID')}
      {renderRow(def, defSlots, 'DEF')}
      {renderRow(gk,  1,        'GK')}
    </LinearGradient>
  );
}
const PITCH_H = 260;
const pSt = StyleSheet.create({
  pitch:       { height: PITCH_H, justifyContent: 'space-evenly', paddingVertical: 8, borderRadius: radius.lg, marginHorizontal: spacing.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  centerLine:  { position: 'absolute', top: PITCH_H / 2, left: 20, right: 20, height: 1, backgroundColor: 'rgba(255,255,255,0.12)' },
  centerCircle: { position: 'absolute', top: PITCH_H / 2 - 22, left: width / 2 - 52, width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)', alignSelf: 'center' },
  topGoal:     { position: 'absolute', top: 4, left: width / 2 - 78, width: 56, height: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 3 },
  bottomGoal:  { position: 'absolute', bottom: 4, left: width / 2 - 78, width: 56, height: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 3 },
  row:         { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 },
  rowLabel:    { fontSize: 9, fontWeight: '900', color: 'rgba(255,255,255,0.3)', letterSpacing: 1, width: 28 },
  rowSlots:    { flex: 1, flexDirection: 'row', justifyContent: 'center' },
});

// ─── Player card ─────────────────────────────────────────────────────────────
function PlayerCard({ player, selected, onPress, canAfford, captain, vc }: {
  player: Player; selected: boolean; onPress: () => void;
  canAfford: boolean; captain?: boolean; vc?: boolean;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const posColor  = POS_COLOR[player.position];
  const ini       = initials(player.shortName);
  const dimmed    = !selected && !canAfford;

  function handlePress() {
    if (!selected && !canAfford) return;
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 60, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1,    duration: 60, useNativeDriver: true }),
    ]).start();
    onPress();
  }

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, dimmed && { opacity: 0.35 }]}>
      <TouchableOpacity style={[pcSt.card, selected && pcSt.cardSel]} onPress={handlePress} activeOpacity={0.85}>
        {selected && <View style={pcSt.strip} />}

        <View style={pcSt.avatarWrap}>
          <View style={[pcSt.avatar, { backgroundColor: player.teamColor + '28' }]}>
            <Image source={{ uri: player.photoUrl }} style={pcSt.photo} resizeMode="cover" />
          </View>
          <View style={[pcSt.posBadge, { backgroundColor: posColor }]}>
            <Text style={pcSt.posText}>{player.position}</Text>
          </View>
        </View>

        <View style={pcSt.info}>
          <Text style={[pcSt.name, selected && { color: colors.accent }]} numberOfLines={1}>{player.shortName}</Text>
          <View style={pcSt.metaRow}>
            <View style={[pcSt.teamDot, { backgroundColor: player.teamColor }]} />
            <Text style={pcSt.teamText}>{player.teamAbbr}</Text>
            <Text style={pcSt.sep}>·</Text>
            <Text style={pcSt.pts}>{player.recentPoints} pts</Text>
          </View>
          <View style={pcSt.selRow}>
            <View style={[pcSt.selBar, { width: `${Math.min(player.selectionPct, 100)}%` as any }]} />
            <Text style={pcSt.selText}>{player.selectionPct}% selected</Text>
          </View>
        </View>

        <View style={pcSt.right}>
          {selected ? (
            <View style={pcSt.checkCircle}>
              <Ionicons name="checkmark" size={16} color={colors.accentText} />
            </View>
          ) : (
            <View style={[pcSt.costBadge, !canAfford && pcSt.costRed]}>
              <Text style={[pcSt.costNum, !canAfford && { color: colors.red }]}>{player.cost}</Text>
              <Text style={pcSt.costCr}>cr</Text>
            </View>
          )}
          {selected && <Text style={pcSt.costDim}>{player.cost}cr</Text>}
          {captain && <Text style={pcSt.capTag}>C</Text>}
          {vc      && <Text style={[pcSt.capTag, { backgroundColor: colors.textMuted + '44' }]}>VC</Text>}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}
const pcSt = StyleSheet.create({
  card:       { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, marginBottom: 8, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.sm, overflow: 'hidden' },
  cardSel:    { borderColor: colors.accent + '80', backgroundColor: colors.surfaceMid },
  strip:      { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: colors.accent, borderTopLeftRadius: radius.lg, borderBottomLeftRadius: radius.lg },
  avatarWrap: { position: 'relative', width: 44, flexShrink: 0 },
  avatar:     { width: 44, height: 44, borderRadius: 22, overflow: 'hidden' },
  photo:      { width: '100%', height: '100%' },
  posBadge:   { position: 'absolute', bottom: -2, right: -4, paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4, borderWidth: 1.5, borderColor: colors.bg },
  posText:    { fontSize: 7, fontWeight: '900', color: '#000' },
  info:       { flex: 1 },
  name:       { fontSize: 14, fontWeight: '800', color: colors.textPrimary, marginBottom: 2 },
  metaRow:    { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  teamDot:    { width: 6, height: 6, borderRadius: 3 },
  teamText:   { fontSize: 11, color: colors.textSecondary, fontWeight: '700' },
  sep:        { color: colors.textMuted, fontSize: 10 },
  pts:        { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  selRow:     { flexDirection: 'row', alignItems: 'center', gap: 6 },
  selBar:     { height: 2, backgroundColor: colors.accent + '60', borderRadius: 1, maxWidth: 60 },
  selText:    { fontSize: 9, color: colors.textMuted, fontWeight: '600' },
  right:      { alignItems: 'center', gap: 4, flexShrink: 0 },
  costBadge:  { alignItems: 'center', backgroundColor: colors.surfaceHigh, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.md, minWidth: 48, borderWidth: 1, borderColor: colors.border },
  costRed:    { borderColor: colors.red + '44', backgroundColor: colors.red + '10' },
  costNum:    { fontSize: 17, fontWeight: '900', color: colors.textPrimary, lineHeight: 19 },
  costCr:     { fontSize: 9, color: colors.textMuted, fontWeight: '600' },
  checkCircle:{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', ...shadow.accent },
  costDim:    { fontSize: 10, color: colors.textMuted },
  capTag:     { fontSize: 10, fontWeight: '900', color: colors.gold, backgroundColor: colors.gold + '22', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
});

// ─── Captain/VC card ─────────────────────────────────────────────────────────
function CaptainCard({ player, role, selected, onSelect }: {
  player: Player; role: 'C' | 'VC'; selected: boolean; onSelect: () => void;
}) {
  const ini = initials(player.shortName);
  const isCap = role === 'C';
  return (
    <TouchableOpacity style={[capSt.card, selected && capSt.cardSel]} onPress={onSelect} activeOpacity={0.85}>
      <View style={[capSt.avatar, { backgroundColor: player.teamColor + '28' }]}>
        <Image source={{ uri: player.photoUrl }} style={capSt.photo} resizeMode="cover" />
        {selected && (
          <View style={[capSt.roleBadge, { backgroundColor: isCap ? colors.gold : colors.textSecondary as any }]}>
            <Text style={capSt.roleText}>{role}</Text>
          </View>
        )}
      </View>
      <View style={capSt.info}>
        <Text style={capSt.name} numberOfLines={1}>{player.shortName}</Text>
        <Text style={capSt.sub}>{player.teamAbbr}  ·  {player.position}</Text>
        <Text style={capSt.pts}>{player.recentPoints} pts last match</Text>
      </View>
      <View style={[capSt.multiplier, selected && { backgroundColor: (isCap ? colors.gold : colors.textSecondary) + '22', borderColor: isCap ? colors.gold : colors.textSecondary as any }]}>
        <Text style={[capSt.multVal, { color: isCap ? colors.gold : colors.textSecondary as any }]}>{isCap ? '2×' : '1.5×'}</Text>
        <Text style={capSt.multLabel}>pts</Text>
      </View>
    </TouchableOpacity>
  );
}
const capSt = StyleSheet.create({
  card:       { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, marginBottom: 8, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  cardSel:    { borderColor: colors.gold + '80', backgroundColor: colors.surfaceMid },
  avatar:     { width: 48, height: 48, borderRadius: 24, overflow: 'hidden' },
  photo:      { width: '100%', height: '100%' },
  roleBadge:  { position: 'absolute', bottom: -2, right: -2, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.bg },
  roleText:   { fontSize: 9, fontWeight: '900', color: '#000' },
  info:       { flex: 1 },
  name:       { fontSize: 14, fontWeight: '800', color: colors.textPrimary, marginBottom: 3 },
  sub:        { fontSize: 11, color: colors.textMuted, marginBottom: 2 },
  pts:        { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  multiplier: { width: 52, height: 52, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 1 },
  multVal:    { fontSize: 18, fontWeight: '900', color: colors.textMuted },
  multLabel:  { fontSize: 9, color: colors.textMuted, fontWeight: '600' },
});

// ─── Validation helper ────────────────────────────────────────────────────────
function validateTeam(players: Player[]): string | null {
  const { minGK, maxGK, minDEF, maxDEF, minMID, maxMID, minFWD, maxFWD, totalPlayers, maxFromOneTeam } = TEAM_RULES;
  const count = (pos: Player['position']) => players.filter((p) => p.position === pos).length;
  const gk = count('GK'), def = count('DEF'), mid = count('MID'), fwd = count('FWD');

  if (players.length < totalPlayers) return `Select ${totalPlayers - players.length} more player${players.length < totalPlayers - 1 ? 's' : ''}`;
  if (gk < minGK || gk > maxGK) return `Need exactly ${minGK} GK`;
  if (def < minDEF) return `Need at least ${minDEF} DEF (have ${def})`;
  if (def > maxDEF) return `Max ${maxDEF} DEF allowed`;
  if (mid < minMID) return `Need at least ${minMID} MID (have ${mid})`;
  if (mid > maxMID) return `Max ${maxMID} MID allowed`;
  if (fwd < minFWD) return `Need at least ${minFWD} FWD (have ${fwd})`;
  if (fwd > maxFWD) return `Max ${maxFWD} FWD allowed`;

  const teams = new Set(players.map((p) => p.teamAbbr));
  for (const team of teams) {
    if (players.filter((p) => p.teamAbbr === team).length > maxFromOneTeam) {
      return `Max ${maxFromOneTeam} players from one team`;
    }
  }
  return null;
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function DraftScreen() {
  const { fixtureId } = useLocalSearchParams<{ fixtureId: string }>();
  const router = useRouter();
  const fixture    = fixtures.find((f) => f.id === fixtureId) ?? fixtures[0];
  const allPlayers = getPlayers(fixture);

  const [selected,   setSelected]   = useState<Player[]>([]);
  const [posFilter,  setPosFilter]  = useState<PosFilter>('ALL');
  const [sort,       setSort]       = useState<SortKey>('pts');
  const [step,       setStep]       = useState<Step>('select');
  const [captain,    setCaptain]    = useState<Player | null>(null);
  const [viceCap,    setViceCap]    = useState<Player | null>(null);

  const spent     = selected.reduce((s, p) => s + p.cost, 0);
  const remaining = BUDGET - spent;

  const validationError = validateTeam(selected);
  const isReady = !validationError;

  const posCount = (pos: Player['position']) => selected.filter((p) => p.position === pos).length;

  function togglePlayer(player: Player) {
    const idx = selected.findIndex((p) => p.id === player.id);
    if (idx >= 0) {
      setSelected((s) => s.filter((p) => p.id !== player.id));
      if (captain?.id === player.id) setCaptain(null);
      if (viceCap?.id === player.id) setViceCap(null);
      return;
    }
    if (selected.length >= TEAM_RULES.totalPlayers) {
      Alert.alert('Team Full', 'Remove a player to swap in another.');
      return;
    }
    if (remaining < player.cost) {
      Alert.alert('Insufficient Credits', `Need ${player.cost}cr · you have ${remaining.toFixed(1)}cr.`);
      return;
    }
    const teamCount = selected.filter((p) => p.teamAbbr === player.teamAbbr).length;
    if (teamCount >= TEAM_RULES.maxFromOneTeam) {
      Alert.alert('Team Limit', `Max ${TEAM_RULES.maxFromOneTeam} players from ${player.teamAbbr}.`);
      return;
    }
    const posArr = selected.filter((p) => p.position === player.position);
    const maxForPos = player.position === 'GK' ? TEAM_RULES.maxGK : player.position === 'FWD' ? TEAM_RULES.maxFWD : player.position === 'DEF' ? TEAM_RULES.maxDEF : TEAM_RULES.maxMID;
    if (posArr.length >= maxForPos) {
      Alert.alert('Position Limit', `Max ${maxForPos} ${player.position}s allowed.`);
      return;
    }
    setSelected((s) => [...s, player]);
  }

  function handlePreview() {
    if (validationError) {
      Alert.alert('Incomplete Team', validationError);
      return;
    }
    setStep('captain');
  }

  function handleCaptainSelect(player: Player) {
    setCaptain(player);
    if (viceCap?.id === player.id) setViceCap(null);
    setStep('vc');
  }

  function handleVcSelect(player: Player) {
    setViceCap(player);
    setStep('preview');
  }

  function handleLockIn() {
    if (!captain || !viceCap) {
      Alert.alert('Captain Required', 'Please select your Captain and Vice-Captain.');
      return;
    }
    router.replace({
      pathname: '/duel/live',
      params: {
        fixtureId,
        squadIds:  selected.map((p) => p.id).join(','),
        captainId: captain.id,
        vcId:      viceCap.id,
      },
    });
  }

  const filtered = allPlayers
    .filter((p) => posFilter === 'ALL' || p.position === posFilter)
    .sort((a, b) => {
      if (sort === 'cost') return b.cost - a.cost;
      if (sort === 'sel')  return b.selectionPct - a.selectionPct;
      return b.recentPoints - a.recentPoints;
    });

  // ── Step: select players ─────────────────────────────────────────────────
  if (step === 'select') {
    return (
      <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={st.header}>
          <TouchableOpacity style={st.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={st.headerCenter}>
            <Text style={st.headerTitle}>Create Team</Text>
            <Text style={st.headerSub}>{fixture.homeAbbr} vs {fixture.awayAbbr}</Text>
          </View>
          <View style={st.creditsBadge}>
            <Text style={[st.creditsNum, remaining < 10 && { color: colors.red }]}>{remaining.toFixed(1)}</Text>
            <Text style={st.creditsCr}>cr left</Text>
          </View>
        </View>

        {/* Pitch */}
        <View style={st.pitchWrap}>
          <PitchView squad={selected} onRemove={(id) => setSelected((s) => s.filter((p) => p.id !== id))} />
        </View>

        <BudgetBar spent={spent} budget={BUDGET} />

        {/* Position count bar */}
        <View style={st.posBar}>
          {(['GK', 'DEF', 'MID', 'FWD'] as Player['position'][]).map((pos) => {
            const cnt = posCount(pos);
            const min = pos === 'GK' ? TEAM_RULES.minGK : pos === 'DEF' ? TEAM_RULES.minDEF : pos === 'MID' ? TEAM_RULES.minMID : TEAM_RULES.minFWD;
            const ok = cnt >= min;
            return (
              <View key={pos} style={[st.posChip, ok && st.posChipOk]}>
                <View style={[st.posDot, { backgroundColor: POS_COLOR[pos] }]} />
                <Text style={[st.posChipText, ok && { color: POS_COLOR[pos] }]}>{pos} {cnt}</Text>
              </View>
            );
          })}
          <Text style={st.playerCount}>{selected.length}/11</Text>
        </View>

        {/* Filter tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.filterScroll} contentContainerStyle={st.filterRow}>
          {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as PosFilter[]).map((pos) => {
            const active = posFilter === pos;
            return (
              <TouchableOpacity key={pos} style={[st.filterChip, active && st.filterChipActive]} onPress={() => setPosFilter(pos)} activeOpacity={0.8}>
                {pos !== 'ALL' && <View style={[st.filterDot, { backgroundColor: POS_COLOR[pos as Player['position']] }]} />}
                <Text style={[st.filterText, active && { color: colors.accent }]}>{pos}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sort row */}
        <View style={st.sortRow}>
          <Text style={st.sortLabel}>Sort:</Text>
          {([['pts', 'Points'], ['cost', 'Credits'], ['sel', 'Selected %']] as [SortKey, string][]).map(([k, label]) => (
            <TouchableOpacity key={k} style={[st.sortChip, sort === k && st.sortChipActive]} onPress={() => setSort(k)} activeOpacity={0.8}>
              <Text style={[st.sortText, sort === k && { color: colors.accent }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Column headers */}
        <View style={st.colHeaders}>
          <Text style={st.colLeft}>PLAYER  /  TEAM</Text>
          <Text style={st.colRight}>CREDITS</Text>
        </View>

        {/* Player list */}
        <FlatList
          data={filtered}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <PlayerCard
              player={item}
              selected={selected.some((s) => s.id === item.id)}
              onPress={() => togglePlayer(item)}
              canAfford={remaining >= item.cost || selected.some((s) => s.id === item.id)}
              captain={captain?.id === item.id}
              vc={viceCap?.id === item.id}
            />
          )}
          contentContainerStyle={st.listContent}
          showsVerticalScrollIndicator={false}
          style={st.list}
        />

        {/* Footer */}
        <View style={st.footer}>
          <TouchableOpacity style={[st.previewBtn, isReady && shadow.accent]} onPress={handlePreview} activeOpacity={0.87}>
            {isReady ? (
              <LinearGradient colors={[colors.accent, '#88CC00']} style={st.previewInner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={st.previewText}>PREVIEW TEAM</Text>
                <Ionicons name="arrow-forward" size={18} color={colors.accentText} />
              </LinearGradient>
            ) : (
              <View style={[st.previewInner, { backgroundColor: colors.surface }]}>
                <Text style={st.previewTextDim}>{validationError ?? `Select ${TEAM_RULES.totalPlayers - selected.length} more players`}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Step: captain selection ───────────────────────────────────────────────
  if (step === 'captain') {
    return (
      <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
        <GlowBackground />
        <View style={st.header}>
          <TouchableOpacity style={st.backBtn} onPress={() => setStep('select')} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={st.headerCenter}>
            <Text style={st.headerTitle}>Select Captain</Text>
            <Text style={st.headerSub}>Gets 2× points</Text>
          </View>
          <View style={st.capBadgeWrap}>
            <Text style={st.capBadgeText}>1/2</Text>
          </View>
        </View>

        <View style={st.capHint}>
          <Ionicons name="star" size={16} color={colors.gold} />
          <Text style={st.capHintText}>Your Captain earns <Text style={{ color: colors.gold, fontWeight: '900' }}>2× fantasy points</Text> — pick your highest-scoring player</Text>
        </View>

        <FlatList
          data={selected}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <CaptainCard player={item} role="C" selected={captain?.id === item.id} onSelect={() => handleCaptainSelect(item)} />
          )}
          contentContainerStyle={[st.listContent, { paddingTop: spacing.md }]}
          showsVerticalScrollIndicator={false}
          style={st.list}
        />
      </SafeAreaView>
    );
  }

  // ── Step: VC selection ───────────────────────────────────────────────────
  if (step === 'vc') {
    const vcOptions = selected.filter((p) => p.id !== captain?.id);
    return (
      <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
        <GlowBackground />
        <View style={st.header}>
          <TouchableOpacity style={st.backBtn} onPress={() => setStep('captain')} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={st.headerCenter}>
            <Text style={st.headerTitle}>Select Vice Captain</Text>
            <Text style={st.headerSub}>Gets 1.5× points</Text>
          </View>
          <View style={[st.capBadgeWrap, { backgroundColor: colors.textMuted + '22', borderColor: colors.textMuted + '44' }]}>
            <Text style={[st.capBadgeText, { color: colors.textMuted }]}>2/2</Text>
          </View>
        </View>

        {captain && (
          <View style={st.capSelected}>
            <Ionicons name="star" size={14} color={colors.gold} />
            <Text style={st.capSelectedText}>Captain: <Text style={{ color: colors.gold, fontWeight: '800' }}>{captain.shortName}</Text></Text>
          </View>
        )}

        <View style={[st.capHint, { borderColor: colors.textMuted + '30', backgroundColor: colors.textMuted + '10' }]}>
          <Ionicons name="star-half" size={16} color={colors.textSecondary} />
          <Text style={st.capHintText}>Your Vice-Captain earns <Text style={{ color: colors.textSecondary, fontWeight: '900' }}>1.5× fantasy points</Text></Text>
        </View>

        <FlatList
          data={vcOptions}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <CaptainCard player={item} role="VC" selected={viceCap?.id === item.id} onSelect={() => handleVcSelect(item)} />
          )}
          contentContainerStyle={[st.listContent, { paddingTop: spacing.md }]}
          showsVerticalScrollIndicator={false}
          style={st.list}
        />
      </SafeAreaView>
    );
  }

  // ── Step: preview ────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => setStep('vc')} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={st.headerCenter}>
          <Text style={st.headerTitle}>Preview Team</Text>
          <Text style={st.headerSub}>{fixture.homeAbbr} vs {fixture.awayAbbr}</Text>
        </View>
        <View style={st.creditsBadge}>
          <Text style={st.creditsNum}>{remaining.toFixed(1)}</Text>
          <Text style={st.creditsCr}>cr left</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Pitch preview */}
        <View style={[st.pitchWrap, { marginTop: spacing.md }]}>
          <PitchView squad={selected} captainId={captain?.id} vcId={viceCap?.id} />
        </View>

        {/* Captain/VC info */}
        <View style={st.cvRow}>
          {captain && (
            <View style={st.cvCard}>
              <View style={[st.cvBadge, { backgroundColor: colors.gold }]}><Text style={st.cvBadgeText}>C</Text></View>
              <View>
                <Text style={st.cvName}>{captain.shortName}</Text>
                <Text style={st.cvMult}>2× points</Text>
              </View>
            </View>
          )}
          {viceCap && (
            <View style={st.cvCard}>
              <View style={[st.cvBadge, { backgroundColor: colors.textMuted as any }]}><Text style={st.cvBadgeText}>VC</Text></View>
              <View>
                <Text style={st.cvName}>{viceCap.shortName}</Text>
                <Text style={st.cvMult}>1.5× points</Text>
              </View>
            </View>
          )}
        </View>

        {/* Player breakdown table */}
        <Text style={[st.colLeft, { paddingHorizontal: spacing.lg, marginTop: spacing.md }]}>YOUR SQUAD</Text>
        {selected.map((p) => {
          const ini = initials(p.shortName);
          const isCap = captain?.id === p.id;
          const isVC  = viceCap?.id === p.id;
          return (
            <View key={p.id} style={st.playerRow}>
              <View style={[st.playerRowAvatar, { backgroundColor: p.teamColor + '28' }]}>
                <Text style={[st.playerRowAvatarText, { color: p.teamColor }]}>{ini}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.playerRowName}>{p.shortName}</Text>
                <Text style={st.playerRowSub}>{p.teamAbbr}  ·  {p.position}</Text>
              </View>
              {isCap && <View style={[st.playerRowRole, { backgroundColor: colors.gold + '22' }]}><Text style={[st.playerRowRoleText, { color: colors.gold }]}>CAPTAIN</Text></View>}
              {isVC  && <View style={[st.playerRowRole, { backgroundColor: colors.textMuted + '22' }]}><Text style={[st.playerRowRoleText, { color: colors.textMuted }]}>V. CAPT</Text></View>}
              <Text style={st.playerRowCost}>{p.cost}cr</Text>
            </View>
          );
        })}
      </ScrollView>

      {/* Lock in */}
      <View style={st.footer}>
        <TouchableOpacity style={[st.previewBtn, shadow.accent]} onPress={handleLockIn} activeOpacity={0.87}>
          <LinearGradient colors={[colors.accent, '#88CC00']} style={st.previewInner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Ionicons name="lock-closed" size={18} color={colors.accentText} />
            <Text style={st.previewText}>LOCK IN SQUAD</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.accentText} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: colors.bg },
  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn:     { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, flexShrink: 0 },
  headerCenter:{ flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  headerSub:   { fontSize: 11, color: colors.textMuted },
  creditsBadge:{ alignItems: 'center', backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, flexShrink: 0 },
  creditsNum:  { fontSize: 16, fontWeight: '900', color: colors.accent },
  creditsCr:   { fontSize: 9, color: colors.textMuted, fontWeight: '700' },
  pitchWrap:   { paddingVertical: spacing.sm },
  posBar:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 8, gap: spacing.sm },
  posChip:     { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  posChipOk:   { borderColor: colors.accent + '60', backgroundColor: colors.accent + '12' },
  posDot:      { width: 6, height: 6, borderRadius: 3 },
  posChipText: { fontSize: 10, fontWeight: '800', color: colors.textMuted },
  playerCount: { marginLeft: 'auto', fontSize: 13, fontWeight: '900', color: colors.textSecondary },
  filterScroll:{ maxHeight: 46, borderTopWidth: 1, borderTopColor: colors.border },
  filterRow:   { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center', paddingVertical: 8 },
  filterChip:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 5 },
  filterChipActive: { backgroundColor: colors.accent + '20', borderColor: colors.accent },
  filterDot:   { width: 7, height: 7, borderRadius: 4 },
  filterText:  { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  sortRow:     { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border },
  sortLabel:   { fontSize: 10, color: colors.textMuted, fontWeight: '700' },
  sortChip:    { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  sortChipActive: { backgroundColor: colors.accent + '20', borderColor: colors.accent },
  sortText:    { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  colHeaders:  { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border },
  colLeft:     { fontSize: 10, fontWeight: '800', color: colors.textMuted, letterSpacing: 1 },
  colRight:    { fontSize: 10, fontWeight: '800', color: colors.textMuted, letterSpacing: 1 },
  list:        { flex: 1 },
  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  footer:      { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  previewBtn:  { borderRadius: radius.xl, overflow: 'hidden' },
  previewInner:{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: spacing.sm },
  previewText: { fontSize: 16, fontWeight: '900', color: colors.accentText, flex: 1, textAlign: 'center' },
  previewTextDim: { fontSize: 14, fontWeight: '700', color: colors.textMuted, flex: 1, textAlign: 'center' },
  capBadgeWrap: { backgroundColor: colors.gold + '22', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.gold + '44', flexShrink: 0 },
  capBadgeText: { fontSize: 13, fontWeight: '900', color: colors.gold },
  capHint:     { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, margin: spacing.lg, marginBottom: spacing.sm, backgroundColor: colors.gold + '12', borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.gold + '30' },
  capHintText: { flex: 1, fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  capSelected: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  capSelectedText: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  cvRow:       { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, marginTop: spacing.md },
  cvCard:      { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  cvBadge:     { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cvBadgeText: { fontSize: 12, fontWeight: '900', color: '#000' },
  cvName:      { fontSize: 12, fontWeight: '800', color: colors.textPrimary, marginBottom: 2 },
  cvMult:      { fontSize: 10, color: colors.gold, fontWeight: '700' },
  playerRow:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, gap: spacing.sm },
  playerRowAvatar:     { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  playerRowAvatarText: { fontSize: 12, fontWeight: '900' },
  playerRowName:  { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  playerRowSub:   { fontSize: 11, color: colors.textMuted },
  playerRowRole:  { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  playerRowRoleText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  playerRowCost:  { fontSize: 13, fontWeight: '800', color: colors.textSecondary, minWidth: 40, textAlign: 'right' },
});
