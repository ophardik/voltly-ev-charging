import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { submitCommunityReport, CommunityReportType, CommunitySummary } from '@/api/client';
import { colors, radius } from '@/constants/theme';

const OPTIONS: { type: CommunityReportType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { type: 'available', label: 'Available', icon: 'checkmark-circle-outline' },
  { type: 'busy', label: 'Busy', icon: 'people-outline' },
  { type: 'closed', label: 'Closed', icon: 'close-circle-outline' },
  { type: 'working', label: 'Working', icon: 'flash-outline' },
];

interface Props {
  chargerId: number;
  summary?: CommunitySummary | null;
  onReported?: (summary: CommunitySummary) => void;
}

export default function CommunityReportButtons({ chargerId, summary, onReported }: Props) {
  const [loading, setLoading] = useState<CommunityReportType | null>(null);
  const [localSummary, setLocalSummary] = useState(summary);

  const handleReport = async (type: CommunityReportType) => {
    setLoading(type);
    try {
      const res = await submitCommunityReport({ chargerId, type });
      setLocalSummary(res.summary);
      onReported?.(res.summary);
    } catch {
      /* ignore */
    } finally {
      setLoading(null);
    }
  };

  const display = localSummary ?? summary;

  return (
    <View style={styles.wrap}>
      {display?.summary ? (
        <Text style={styles.summary}>{display.summary}</Text>
      ) : (
        <Text style={styles.hint}>Help other drivers — report status:</Text>
      )}
      <View style={styles.row}>
        {OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.type}
            style={styles.chip}
            onPress={() => handleReport(opt.type)}
            disabled={loading !== null}
          >
            {loading === opt.type ? (
              <ActivityIndicator size="small" color={colors.teal} />
            ) : (
              <>
                <Ionicons name={opt.icon} size={12} color={colors.teal} />
                <Text style={styles.chipText}>{opt.label}</Text>
              </>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 10 },
  summary: { color: colors.teal, fontSize: 11, fontWeight: '600', marginBottom: 6 },
  hint: { color: colors.textMuted, fontSize: 11, marginBottom: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { color: colors.text, fontSize: 10, fontWeight: '600' },
});
