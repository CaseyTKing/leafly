import { Platform, StyleSheet } from 'react-native';

/* ---------- Color palettes ---------- */
// Every screen styles itself from these tokens via `makeStyles(colors)` so the
// whole app repaints when the theme changes. Keep the two palettes key-for-key.
//
// Frutiger-Aero-ish treatment: surfaces are *translucent green-tinted glass*
// sitting over a soft sky-meadow background, edged with a bright top highlight.
// `surface` is deliberately semi-opaque — use `surfaceSolid` where content must
// stay readable over a busy backdrop (dropdowns, nav chrome). `tint` / `tintSoft`
// are the two hues of the decorative backdrop orbs (kept slightly different so
// the wash reads two-tone).

export const PALETTES = {
  light: {
    bg: '#d3ecdd',
    surface: 'rgba(240, 249, 244, 0.66)',
    surfaceSolid: 'rgba(240, 249, 244, 0.97)',
    chip: 'rgba(255, 255, 255, 0.45)',
    border: 'rgba(255, 255, 255, 0.60)',
    glassEdge: 'rgba(255, 255, 255, 0.85)',
    glassEdgeSoft: 'rgba(255, 255, 255, 0.35)',
    divider: 'rgba(20, 70, 50, 0.10)',
    text: '#173a2b',
    textBody: '#274c3d',
    textMuted: '#5c7d70',
    textFaint: '#95ada3',
    heading: '#136043',
    accent: '#26a869',
    accentDark: '#0e6b43',
    onAccent: '#ffffff',
    warn: '#d98a0b',
    danger: '#d24a48',
    disabled: 'rgba(20, 70, 50, 0.13)',
    groupHeader: '#5c8a74',
    devButton: '#5f8592',
    inputBg: 'rgba(255, 255, 255, 0.50)',
    overlay: 'rgba(9, 28, 21, 0.42)',
    dot: 'rgba(20, 70, 50, 0.18)',
    shadow: '#0c3f2a',
    accentDeep: '#1c8a54',
    tint: 'rgba(47, 181, 110, 0.12)',
    tintSoft: 'rgba(45, 194, 205, 0.10)',
  },
  // Dark isn't a muted forest any more — a deep teal ground, aqua-tinted glass,
  // vivid spring-green accents and poppy warn/danger, plus a two-tone
  // aqua + lime backdrop.
  dark: {
    bg: '#08201e',
    surface: 'rgba(94, 234, 212, 0.12)',
    surfaceSolid: '#12292b',
    chip: 'rgba(255, 255, 255, 0.08)',
    border: 'rgba(155, 245, 228, 0.20)',
    glassEdge: 'rgba(200, 255, 244, 0.18)',
    glassEdgeSoft: 'rgba(155, 245, 228, 0.10)',
    divider: 'rgba(155, 245, 228, 0.12)',
    text: '#e9f7f2',
    textBody: '#cfe8e0',
    textMuted: '#8fb4ab',
    textFaint: '#688b84',
    heading: '#54edb2',
    accent: '#26cf8b',
    accentDark: '#96f2d0',
    onAccent: '#ffffff',
    warn: '#ffcf4d',
    danger: '#ff7d7d',
    disabled: 'rgba(255, 255, 255, 0.12)',
    groupHeader: '#7cc7b2',
    devButton: '#3f6f7a',
    inputBg: 'rgba(255, 255, 255, 0.08)',
    overlay: 'rgba(2, 14, 15, 0.62)',
    dot: 'rgba(155, 245, 228, 0.22)',
    shadow: '#000000',
    accentDeep: '#14a86c',
    tint: 'rgba(60, 232, 205, 0.16)',
    tintSoft: 'rgba(122, 232, 140, 0.13)',
  },
};

/* ---------- Themed stylesheet factory ---------- */

export function makeStyles(c) {
  // Shared "pane of tinted glass": a translucent fill, a bright lip along the
  // top edge, a softer rim elsewhere, floated on a wide diffuse shadow.
  // Spread into a rule, then set that rule's own borderRadius / spacing.
  const glass = {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.glassEdgeSoft,
    borderTopColor: c.glassEdge,
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 6,
  };

  // Accent surface for primary actions: a flat solid fill, grounded by a
  // hairline darker edge only. No border highlight, no drop shadow — those
  // read as "glow" against the dark theme.
  const gloss = {
    backgroundColor: c.accent,
    borderWidth: 1,
    borderColor: c.accentDeep,
  };

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 30,
    },
    title: {
      fontSize: 38,
      fontWeight: 'bold',
      color: c.heading,
      marginBottom: 15,
      textAlign: 'center',
    },
    // Left-aligned, smaller sibling of `title` for in-app tab screens
    // (Dashboard, My Plants, Water Levels, Settings) — `title` stays the
    // big centered splash/auth treatment (Welcome, Login, Signup).
    screenTitle: {
      fontSize: 26,
      fontWeight: '800',
      color: c.heading,
      marginBottom: 8,
    },
    // Every tab screen's ScrollView sits inside a top-inset SafeAreaView
    // (which carries the flex/background), so the ScrollView itself just
    // needs to fill that space to have a bounded height to scroll within.
    screenScroll: {
      flex: 1,
    },
    subtitle: {
      fontSize: 18,
      color: c.textMuted,
      textAlign: 'center',
      marginBottom: 50,
      lineHeight: 24,
    },
    button: {
      ...gloss,
      paddingVertical: 16,
      paddingHorizontal: 40,
      borderRadius: 20,
      marginBottom: 15,
      minWidth: 220,
    },
    buttonText: {
      color: c.onAccent,
      fontSize: 18,
      fontWeight: '600',
      textAlign: 'center',
    },
    input: {
      width: '75%',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      padding: 12,
      marginBottom: 15,
      fontSize: 16,
      backgroundColor: c.inputBg,
      color: c.textBody,
    },
    buttonDisabled: {
      backgroundColor: c.disabled,
      borderColor: c.border,
    },
    // Small text button under the auth forms ("Forgot password?").
    textLink: {
      marginTop: 14,
      padding: 6,
    },
    textLinkText: {
      color: c.heading,
      fontSize: 15,
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    devButton: {
      backgroundColor: c.devButton,
      borderColor: 'rgba(0, 0, 0, 0.15)',
    },
    weather: {
      fontSize: 22,
      fontWeight: 'bold',
      color: c.accentDark,
      textAlign: 'center',
    },
    box: {
      ...glass,
      width: '47%',
      aspectRatio: 1,
      borderRadius: 16,
      marginVertical: 8,
      padding: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      textAlign: 'center',
      color: c.textBody,
    },
    grid: {
      flex: 1,
      backgroundColor: c.bg,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignContent: 'center',
      padding: 24,
    },
    // Modal specific styles integrated directly into global styles
    modalOverlay: {
      flex: 1,
      backgroundColor: c.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    modalContent: {
      ...glass,
      backgroundColor: c.surfaceSolid,
      width: '100%',
      maxWidth: 420,
      maxHeight: '82%',
      borderRadius: 22,
      padding: 22,
      shadowOpacity: 0.22,
      shadowRadius: 24,
      elevation: 10,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 15,
      color: c.heading,
      textAlign: 'center',
    },
    detailsScreen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    detailsContent: {
      padding: 20,
      paddingTop: 20,
      paddingBottom: 44,
    },
    noDataText: {
      color: c.textMuted,
      textAlign: 'center',
    },

    // Centred hero: big type badge, plant name, a row of quick-fact chips.
    detailsHero: {
      alignItems: 'center',
      marginBottom: 20,
    },
    detailsName: {
      fontSize: 24,
      fontWeight: '800',
      color: c.heading,
      textAlign: 'center',
      marginTop: 12,
    },
    detailsChipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      marginTop: 10,
    },
    detailsChip: {
      paddingVertical: 5,
      paddingHorizontal: 12,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      borderTopColor: c.glassEdge,
      backgroundColor: c.chip,
      marginHorizontal: 4,
      marginVertical: 4,
    },
    detailsChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: c.textBody,
    },

    // Label / value fact rows inside the Details cards.
    detailRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingVertical: 10,
    },
    detailRowDivider: {
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    detailRowLabel: {
      fontSize: 14,
      color: c.textMuted,
      marginRight: 12,
    },
    detailRowValue: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      color: c.text,
      textAlign: 'right',
    },
    detailsMoistureRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    detailsMoistureValue: {
      fontSize: 30,
      fontWeight: '800',
      color: c.heading,
    },
    detailsMoistureBand: {
      fontSize: 13,
      fontWeight: '600',
      color: c.textMuted,
    },

    /* ---------- Details · care history & trends ---------- */
    careChartWrap: {
      alignSelf: 'stretch',
      marginTop: 12,
    },
    careLegendRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      marginTop: 10,
    },
    careLegendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: 8,
      marginVertical: 3,
    },
    careLegendLine: {
      width: 16,
      height: 3,
      borderRadius: 2,
      marginRight: 5,
    },
    careLegendDash: {
      opacity: 0.6,
    },
    careLegendDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      borderWidth: 2,
      borderColor: c.accentDark,
      backgroundColor: c.surfaceSolid,
      marginRight: 5,
    },
    careLegendText: {
      fontSize: 11,
      color: c.textMuted,
    },
    careStatRow: {
      flexDirection: 'row',
      alignSelf: 'stretch',
      marginTop: 14,
    },
    careStat: {
      flex: 1,
      alignItems: 'center',
      paddingHorizontal: 4,
    },
    careStatValue: {
      fontSize: 15,
      fontWeight: '800',
      color: c.accentDark,
    },
    careStatLabel: {
      fontSize: 10.5,
      color: c.textMuted,
      marginTop: 3,
      textAlign: 'center',
    },
    careTrendText: {
      fontSize: 13,
      color: c.textBody,
      textAlign: 'center',
      lineHeight: 19,
      marginTop: 14,
    },
    careChartDisclaimer: {
      fontSize: 11,
      color: c.textFaint,
      fontStyle: 'italic',
      marginTop: 8,
      textAlign: 'center',
      lineHeight: 15,
    },
    careLockRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      marginTop: 8,
      marginBottom: 4,
    },
    careLockText: {
      flex: 1,
      fontSize: 13,
      color: c.textMuted,
      lineHeight: 18,
    },
    careUpgradeButton: {
      ...gloss,
      alignSelf: 'stretch',
      marginTop: 12,
      paddingVertical: 11,
      borderRadius: 14,
      alignItems: 'center',
    },
    careUpgradeButtonText: {
      color: c.onAccent,
      fontSize: 14,
      fontWeight: '700',
    },
    overdueWarningRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginTop: 10,
    },
    overdueWarning: {
      flex: 1,
      color: c.danger,
      fontSize: 13,
      marginLeft: 6,
    },
    warningLabel: {
      color: c.danger,
      fontWeight: '600',
    },
    legendContainer: {
      ...glass,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      borderRadius: 16,
      paddingVertical: 10,
      paddingHorizontal: 10,
      marginBottom: 15,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: 6,
      marginVertical: 3,
    },
    legendText: {
      fontSize: 13,
      fontWeight: '600',
      marginLeft: 4,
    },

    /* ---------- Settings screen ---------- */
    settingsScreen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    settingsContent: {
      padding: 20,
      paddingTop: 32,
      paddingBottom: 48,
    },
    settingsGroupHeader: {
      fontSize: 13,
      fontWeight: '700',
      color: c.groupHeader,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      marginBottom: 8,
      marginLeft: 4,
    },
    settingsGroup: {
      ...glass,
      borderRadius: 18,
      marginBottom: 22,
      overflow: 'hidden',
    },
    settingsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 15,
      paddingHorizontal: 16,
    },
    settingsRowDivider: {
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    settingsRowBody: {
      flex: 1,
    },
    settingsRowLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: c.text,
    },
    settingsRowSubtitle: {
      fontSize: 13,
      color: c.textMuted,
      marginTop: 2,
    },
    settingsRowChevron: {
      marginLeft: 8,
    },

    /* ---------- Settings modals ---------- */
    modalScroll: {
      alignSelf: 'stretch',
    },
    modalScrollContent: {
      paddingBottom: 4,
    },
    modalCloseButton: {
      ...gloss,
      paddingVertical: 14,
      borderRadius: 18,
      marginTop: 18,
      alignItems: 'center',
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    settingLabel: {
      fontSize: 15,
      color: c.textBody,
      flex: 1,
      paddingRight: 12,
    },
    settingBlock: {
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    optionGroup: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: 10,
    },
    optionButton: {
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      marginRight: 8,
      marginBottom: 8,
    },
    optionButtonActive: {
      backgroundColor: c.accent,
      borderColor: c.accentDeep,
    },
    optionText: {
      fontSize: 14,
      color: c.textMuted,
    },
    optionTextActive: {
      color: c.onAccent,
      fontWeight: '600',
    },
    settingsActionButton: {
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    settingsActionLast: {
      borderBottomWidth: 0,
    },
    settingsActionText: {
      fontSize: 15,
      color: c.accent,
      fontWeight: '600',
    },
    dangerAction: {},
    dangerActionText: {
      color: c.danger,
    },
    settingsInput: {
      borderWidth: 1,
      borderColor: c.border,
      borderTopColor: c.glassEdge,
      borderRadius: 14,
      padding: 10,
      fontSize: 15,
      marginTop: 10,
      backgroundColor: c.inputBg,
      color: c.textBody,
    },
    versionText: {
      textAlign: 'center',
      color: c.textFaint,
      fontSize: 13,
      marginTop: 16,
    },

    /* ---------- Tutorial walkthrough ---------- */
    // Every step renders at the same fixed size (tutorialCard). Only when the
    // user opens a settings disclosure does that one card grow (…Expanded).
    tutorialCard: {
      ...glass,
      backgroundColor: c.surfaceSolid,
      width: '100%',
      maxWidth: 420,
      height: 380,
      maxHeight: '82%',
      borderRadius: 22,
      padding: 22,
      shadowOpacity: 0.22,
      shadowRadius: 24,
      elevation: 10,
    },
    tutorialCardExpanded: {
      height: 'auto',
      minHeight: 380,
      maxHeight: '88%',
    },
    tutorialScroll: {
      flexGrow: 1,
      flexShrink: 1,
      alignSelf: 'stretch',
    },
    tutorialScrollExpanded: {
      flexGrow: 0,
    },
    tutorialProgressRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 14,
    },
    tutorialDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: c.dot,
      marginHorizontal: 3,
    },
    tutorialDotActive: {
      backgroundColor: c.accent,
      width: 18,
    },
    tutorialBody: {
      alignItems: 'center',
      paddingVertical: 4,
    },
    tutorialIcon: {
      marginBottom: 8,
    },
    tutorialText: {
      fontSize: 15,
      color: c.textBody,
      lineHeight: 22,
      textAlign: 'center',
    },
    tutorialControls: {
      alignSelf: 'stretch',
      marginTop: 10,
    },
    tutorialDisclosure: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.chip,
    },
    tutorialDisclosureText: {
      fontSize: 14,
      fontWeight: '600',
      color: c.accent,
    },
    tutorialDisclosureChevron: {
      marginLeft: 8,
    },
    tutorialDisclosureBody: {
      marginTop: 4,
    },
    tutorialNavRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 12,
    },
    tutorialNavButton: {
      paddingVertical: 12,
      paddingHorizontal: 18,
      borderRadius: 16,
      backgroundColor: c.chip,
      minWidth: 76,
      alignItems: 'center',
    },
    tutorialNavButtonHidden: {
      opacity: 0,
    },
    tutorialNavPrimary: {
      ...gloss,
      paddingVertical: 12,
      paddingHorizontal: 18,
      borderRadius: 16,
      minWidth: 76,
      alignItems: 'center',
    },
    tutorialNavText: {
      fontSize: 15,
      fontWeight: '600',
      color: c.textMuted,
    },
    tutorialNavPrimaryText: {
      color: c.onAccent,
    },
    tutorialSkip: {
      paddingVertical: 12,
      paddingHorizontal: 8,
    },
    tutorialSkipText: {
      fontSize: 14,
      color: c.textFaint,
    },

    /* ---------- Dashboard ---------- */
    dashboardScreen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    dashboardContent: {
      padding: 20,
      paddingTop: 28,
      paddingBottom: 44,
    },
    dashboardDate: {
      fontSize: 14,
      color: c.textMuted,
      marginBottom: 18,
    },
    // "Remove plant" at the bottom of the Details screen.
    removePlantButton: {
      marginTop: 6,
      alignItems: 'center',
    },
    // "Use my location" on the weather card / screen (no location yet).
    locationPromptButton: {
      alignSelf: 'flex-start',
      marginTop: 10,
    },
    // "Can't reach the cloud" banner (static/syncNotice.js).
    syncNotice: {
      fontSize: 12,
      color: c.textMuted,
      marginBottom: 14,
    },
    // Title + date on the left, the "Ask Willow" button pinned top-right.
    dashboardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
    },
    dashboardHeaderText: {
      flex: 1,
    },
    askAiButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: c.accent,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.accentDeep,
      marginTop: 2,
    },
    askAiButtonText: {
      color: c.onAccent,
      fontSize: 13,
      fontWeight: '600',
    },
    dashboardCard: {
      ...glass,
      borderRadius: 18,
      padding: 16,
      marginBottom: 18,
    },
    dashboardSectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: c.heading,
      marginBottom: 10,
    },
    dashboardWeatherRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    dashboardWeatherStat: {
      flex: 1,
      alignItems: 'center',
    },
    dashboardWeatherValue: {
      fontSize: 17,
      fontWeight: '700',
      color: c.accentDark,
    },
    dashboardWeatherLabel: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
    },
    dashboardEmpty: {
      color: c.textMuted,
      textAlign: 'center',
      paddingVertical: 10,
    },

    /* ---------- Empty states ---------- */
    emptyState: {
      alignItems: 'center',
      paddingVertical: 16,
    },
    emptyStateIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    emptyStateText: {
      color: c.textMuted,
      textAlign: 'center',
      fontSize: 14,
      paddingHorizontal: 16,
    },
    screenFooter: {
      alignItems: 'center',
      paddingTop: 22,
      paddingBottom: 6,
    },
    screenFooterBadge: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    screenFooterIcon: {
      opacity: 0.65,
    },
    plantRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    plantRowLast: {
      borderBottomWidth: 0,
      paddingBottom: 0,
    },
    plantRowTouchable: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 12,
    },
    plantRowBody: {
      flex: 1,
      paddingRight: 12,
    },
    plantRowName: {
      fontSize: 15,
      fontWeight: '600',
      color: c.text,
    },
    plantRowStatus: {
      fontSize: 13,
      color: c.textMuted,
      marginTop: 2,
    },
    plantRowStatusOverdue: {
      color: c.danger,
      fontWeight: '600',
    },
    waterButton: {
      backgroundColor: c.accent,
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.accentDeep,
    },
    waterButtonText: {
      color: c.onAccent,
      fontWeight: '600',
      fontSize: 13,
    },

    /* ---------- Dashboard · sensor batteries ---------- */
    sensorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    sensorRowLast: {
      borderBottomWidth: 0,
      paddingBottom: 0,
    },
    sensorRowBody: {
      flex: 1,
      paddingRight: 12,
    },
    sensorName: {
      fontSize: 15,
      fontWeight: '600',
      color: c.text,
    },
    sensorMeta: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
    },
    sensorBattery: {
      width: 96,
      alignItems: 'flex-end',
    },
    sensorBatteryTrack: {
      width: '100%',
      height: 8,
      borderRadius: 4,
      backgroundColor: c.chip,
      borderWidth: 1,
      borderColor: c.glassEdgeSoft,
      overflow: 'hidden',
    },
    sensorBatteryFill: {
      height: '100%',
      borderRadius: 4,
    },
    sensorBatteryPctRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
    },
    sensorBatteryPct: {
      fontSize: 12,
      fontWeight: '700',
      marginLeft: 2,
    },
    sensorDisclaimer: {
      fontSize: 11,
      color: c.textFaint,
      fontStyle: 'italic',
      marginTop: 10,
      textAlign: 'center',
    },

    /* ---------- Dashboard · Willow (the "Ask Willow" plant assistant) ---------- */
    // A tall chat sheet. KeyboardAvoidingView wraps it; the card itself is a
    // fixed-height column: header / scrolling transcript / composer.
    assistantKav: {
      flex: 1,
    },
    assistantCard: {
      ...glass,
      backgroundColor: c.surfaceSolid,
      width: '100%',
      maxWidth: 460,
      height: '86%',
      borderRadius: 22,
      overflow: 'hidden',
      shadowOpacity: 0.22,
      shadowRadius: 24,
      elevation: 10,
    },
    assistantHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    assistantTitleWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    assistantTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: c.heading,
    },
    assistantHeaderActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    assistantScroll: {
      flex: 1,
    },
    assistantScrollContent: {
      padding: 16,
      gap: 10,
    },
    assistantBubble: {
      maxWidth: '86%',
      borderRadius: 16,
      paddingVertical: 10,
      paddingHorizontal: 13,
    },
    assistantBubbleAI: {
      alignSelf: 'flex-start',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.glassEdgeSoft,
      borderTopColor: c.glassEdge,
    },
    assistantBubbleUser: {
      alignSelf: 'flex-end',
      backgroundColor: c.accent,
      borderWidth: 1,
      borderColor: c.accentDeep,
    },
    assistantBubbleError: {
      borderColor: c.danger,
    },
    assistantBubbleText: {
      fontSize: 14,
      lineHeight: 20,
      color: c.textBody,
    },
    assistantBubbleTextUser: {
      color: c.onAccent,
    },
    assistantTyping: {
      paddingVertical: 12,
      paddingHorizontal: 16,
    },
    assistantSuggestions: {
      marginTop: 4,
      gap: 8,
    },
    assistantChip: {
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: c.border,
      borderTopColor: c.glassEdge,
      backgroundColor: c.chip,
      borderRadius: 16,
      paddingVertical: 9,
      paddingHorizontal: 13,
    },
    assistantChipText: {
      fontSize: 13,
      fontWeight: '600',
      color: c.accentDark,
    },
    assistantComposer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 8,
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 8,
      borderTopWidth: 1,
      borderTopColor: c.divider,
    },
    assistantInput: {
      flex: 1,
      minHeight: 42,
      maxHeight: 120,
      borderWidth: 1,
      borderColor: c.border,
      borderTopColor: c.glassEdge,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingTop: 10,
      paddingBottom: 10,
      fontSize: 14,
      backgroundColor: c.inputBg,
      color: c.textBody,
    },
    assistantSend: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.accent,
      borderWidth: 1,
      borderColor: c.accentDeep,
    },
    assistantDisclaimer: {
      fontSize: 11,
      color: c.textFaint,
      textAlign: 'center',
      paddingHorizontal: 16,
      paddingBottom: 10,
    },
    assistantSetup: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 28,
      gap: 10,
    },
    assistantSetupTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: c.heading,
    },
    assistantSetupText: {
      fontSize: 14,
      lineHeight: 20,
      color: c.textMuted,
      textAlign: 'center',
    },
    assistantSetupButton: {
      ...gloss,
      flex: 1,
      paddingVertical: 14,
      borderRadius: 16,
      alignItems: 'center',
    },
    assistantCode: {
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
      fontSize: 12.5,
      color: c.textBody,
    },

    /* ---------- Water Levels screen ---------- */
    waterScreen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    waterContent: {
      padding: 20,
      paddingTop: 28,
      paddingBottom: 44,
    },
    waterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    waterRowLast: {
      borderBottomWidth: 0,
      paddingBottom: 0,
    },
    waterRowTouchable: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 12,
    },
    waterRowBody: {
      flex: 1,
      paddingRight: 12,
    },
    waterPlantName: {
      fontSize: 15,
      fontWeight: '600',
      color: c.text,
    },
    waterPlantMeta: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
    },
    waterMoisture: {
      width: 96,
      alignItems: 'flex-end',
    },
    waterMoistureTrack: {
      width: '100%',
      height: 8,
      borderRadius: 4,
      backgroundColor: c.chip,
      borderWidth: 1,
      borderColor: c.glassEdgeSoft,
      overflow: 'hidden',
    },
    waterMoistureFill: {
      height: '100%',
      borderRadius: 4,
    },
    waterMoisturePct: {
      fontSize: 12,
      fontWeight: '700',
      marginTop: 4,
    },
    waterDisclaimer: {
      fontSize: 11,
      color: c.textFaint,
      fontStyle: 'italic',
      marginTop: 10,
      textAlign: 'center',
    },

    /* ---------- My Plants screen ---------- */
    plantsScreen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    plantsContent: {
      padding: 20,
      paddingTop: 28,
      paddingBottom: 44,
    },
    plantsSearchInput: {
      width: '100%',
    },
    plantsSearchDropdown: {
      position: 'absolute',
      top: '100%',
      left: 0,
      right: 0,
      marginTop: 6,
      backgroundColor: c.surfaceSolid,
      borderRadius: 14,
      maxHeight: 260,
      borderWidth: 1,
      borderColor: c.border,
      borderTopColor: c.glassEdge,
      overflow: 'hidden',
      zIndex: 20,
      elevation: 5,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.16,
      shadowRadius: 14,
    },
    plantsSearchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.divider,
    },
    plantsSearchRowText: {
      flex: 1,
      fontSize: 15,
      color: c.textBody,
    },
    plantsSearchEmpty: {
      color: c.textMuted,
      marginLeft: 6,
    },
    plantsSearchEmptyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 14,
    },
    // Hint shown only when every plant is still in the "Unsorted" group.
    plantsGroupHint: {
      fontSize: 12,
      color: c.textMuted,
      marginBottom: 8,
    },
    // Trailing "file this plant into a room" button on each plant row.
    plantMoveButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.chip,
      borderWidth: 1,
      borderColor: c.border,
      marginLeft: 8,
    },
    // Room picker modal: "new room" input + add button.
    locationAddRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 16,
    },
    locationAddInput: {
      flex: 1,
      marginTop: 0,
    },
    locationAddButton: {
      width: 44,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.accent,
      borderWidth: 1,
      borderColor: c.accentDeep,
    },

    /* ---------- Shop screen ---------- */
    shopScreen: {
      flex: 1,
      backgroundColor: c.bg,
    },
    shopContent: {
      padding: 20,
      paddingTop: 28,
      paddingBottom: 44,
    },
    // Current-subscription card — solid surface so it reads as the anchor of
    // the screen, above the translucent product cards.
    shopPlanCard: {
      ...glass,
      backgroundColor: c.surfaceSolid,
      borderRadius: 20,
      padding: 18,
      marginBottom: 24,
    },
    shopPlanEyebrow: {
      fontSize: 12,
      fontWeight: '700',
      color: c.groupHeader,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      marginBottom: 8,
    },
    shopPlanHeader: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
    },
    shopPlanName: {
      fontSize: 20,
      fontWeight: '800',
      color: c.heading,
      flex: 1,
      paddingRight: 12,
    },
    shopPlanPrice: {
      fontSize: 16,
      fontWeight: '700',
      color: c.accentDark,
    },
    shopPlanTier: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textMuted,
    },
    shopPlanTagline: {
      fontSize: 13,
      color: c.textMuted,
      marginTop: 4,
      lineHeight: 19,
    },
    shopPlanFeatures: {
      marginTop: 14,
      gap: 8,
    },
    shopFeatureRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    shopFeatureText: {
      fontSize: 14,
      color: c.textBody,
      flex: 1,
    },
    shopPlanButton: {
      ...gloss,
      marginTop: 18,
      paddingVertical: 13,
      borderRadius: 16,
      alignItems: 'center',
    },
    shopPlanButtonText: {
      color: c.onAccent,
      fontSize: 15,
      fontWeight: '700',
    },
    shopProductCard: {
      ...glass,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      borderRadius: 16,
      padding: 14,
      marginBottom: 12,
    },
    shopProductBadge: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    shopProductBody: {
      flex: 1,
    },
    shopProductName: {
      fontSize: 15,
      fontWeight: '700',
      color: c.text,
    },
    shopProductBlurb: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
      lineHeight: 17,
    },
    shopProductPrice: {
      fontSize: 14,
      fontWeight: '700',
      color: c.accentDark,
    },
    shopDisclaimer: {
      fontSize: 11,
      color: c.textFaint,
      fontStyle: 'italic',
      marginTop: 10,
      textAlign: 'center',
      lineHeight: 16,
    },

    /* ---------- Shop · plan picker modal ---------- */
    shopModalPlan: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 16,
      padding: 14,
      marginBottom: 12,
    },
    // Active tier: accent rim so the current plan is obvious at a glance.
    shopModalPlanCurrent: {
      borderColor: c.accent,
      backgroundColor: c.chip,
    },
    shopModalPlanTier: {
      fontSize: 11,
      fontWeight: '700',
      color: c.groupHeader,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    shopModalPlanHead: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
    },
    shopModalPlanName: {
      fontSize: 17,
      fontWeight: '800',
      color: c.heading,
      flex: 1,
      paddingRight: 12,
    },
    shopModalPlanPrice: {
      fontSize: 14,
      fontWeight: '700',
      color: c.accentDark,
    },
    shopModalPlanTagline: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
      lineHeight: 17,
    },
    shopModalPlanButton: {
      ...gloss,
      marginTop: 12,
      paddingVertical: 11,
      borderRadius: 14,
      alignItems: 'center',
    },
    shopModalPlanButtonText: {
      color: c.onAccent,
      fontSize: 14,
      fontWeight: '700',
    },
    shopModalPlanCurrentTag: {
      marginTop: 12,
      paddingVertical: 11,
      borderRadius: 14,
      alignItems: 'center',
      backgroundColor: c.chip,
      borderWidth: 1,
      borderColor: c.border,
    },
    shopModalPlanCurrentTagText: {
      color: c.textMuted,
      fontSize: 14,
      fontWeight: '700',
    },
    shopModalNote: {
      fontSize: 11,
      color: c.textFaint,
      fontStyle: 'italic',
      textAlign: 'center',
      marginTop: 4,
    },
  });
}

/* Back-compat: a default light stylesheet for any code not yet on the hook. */
export const styles = makeStyles(PALETTES.light);
