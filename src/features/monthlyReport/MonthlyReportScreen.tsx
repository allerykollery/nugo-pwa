import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { LineIcon } from '@/components/LineIcon';
import { fontFamily, palette } from '@/constants/design';
import {
  getMonthlyReport,
  reportMonthOptions,
  type MonthlyReportData,
  type ReportMonthId,
} from '@/features/monthlyReport/data';
import {
  AnimatedBar,
  CountUp,
  ObjectMotion,
  Reveal,
  useFirstMotion,
  useReducedMotion,
} from '@/features/monthlyReport/motion';
import { visitTitles } from '@/lib/visits';

const reportImages = {
  door: require('../../../assets/images/report/door.png'),
  parcel: require('../../../assets/images/report/parcel.png'),
  envelope: require('../../../assets/images/report/envelope.png'),
  wrench: require('../../../assets/images/report/wrench.png'),
  calendar: require('../../../assets/images/report/calendar.png'),
  keys: require('../../../assets/images/report/keys.png'),
  bubblePurple: require('../../../assets/images/report/bubble-purple.png'),
  bubbleMint: require('../../../assets/images/report/bubble-mint.png'),
  stopwatch: require('../../../assets/images/report/stopwatch.png'),
};

type ViewportBounds = { top: number; bottom: number };
type MotionRegistryValue = {
  getBounds: () => ViewportBounds;
  register: (check: () => void) => () => void;
  requestCheck: () => void;
};

const MotionRegistry = createContext<MotionRegistryValue | null>(null);

export function MonthlyReportScreen() {
  const params = useLocalSearchParams<{ from?: string; instance?: string }>();
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const reduced = reducedMotion === true;

  if (!focused) {
    return <SafeAreaView edges={['top']} style={styles.safeArea} />;
  }

  return (
    <MonthlyReportSession
      from={params.from}
      instance={String(params.instance ?? 'open')}
      key={String(params.instance ?? 'open')}
      reduced={reduced}
    />
  );
}

function MonthlyReportSession({
  from,
  instance,
  reduced,
}: {
  from?: string;
  instance: string;
  reduced: boolean;
}) {
  const [monthId, setMonthId] = useState<ReportMonthId>('2026-11');
  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const viewportRef = useRef<View>(null);
  const viewportBounds = useRef<ViewportBounds>({ top: 0, bottom: 0 });
  const motionChecks = useRef(new Set<() => void>());
  const reportData = getMonthlyReport(monthId);
  const report = reportData && reportData.totalVisits > 0 ? reportData : null;
  const monthOption = reportMonthOptions.find((option) => option.id === monthId);

  const requestMotionCheck = useCallback(() => {
    for (const check of motionChecks.current) check();
  }, []);

  const registerMotionCheck = useCallback((check: () => void) => {
    motionChecks.current.add(check);
    return () => motionChecks.current.delete(check);
  }, []);

  const updateViewportBounds = useCallback(() => {
    viewportRef.current?.measureInWindow((_x, y, _width, height) => {
      viewportBounds.current = { top: y, bottom: y + height };
      requestMotionCheck();
    });
  }, [requestMotionCheck]);

  const motionRegistry: MotionRegistryValue = {
    getBounds: () => viewportBounds.current,
    register: registerMotionCheck,
    requestCheck: requestMotionCheck,
  };

  const selectMonth = (next: ReportMonthId) => {
    setMonthMenuOpen(false);
    if (next === monthId) return;
    setMonthId(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={`${from === 'settings' ? '설정' : '홈'}으로 돌아가기`}
          accessibilityRole="button"
          hitSlop={10}
          onPress={() => router.replace(from === 'settings' ? '/settings' : '/')}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <LineIcon color={palette.ink} name="back" size={24} />
        </Pressable>
        <Text style={styles.headerTitle}>월간 리포트</Text>
        <View style={styles.monthPickerWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: monthMenuOpen }}
            onPress={() => setMonthMenuOpen((open) => !open)}
            style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}>
            <Text style={styles.monthButtonText}>{monthOption?.label}</Text>
            <Text style={styles.monthChevron}>{monthMenuOpen ? '⌃' : '⌄'}</Text>
          </Pressable>
          {monthMenuOpen ? (
            <View style={styles.monthMenu}>
              {reportMonthOptions.map((option) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: option.id === monthId }}
                  key={option.id}
                  onPress={() => selectMonth(option.id)}
                  style={[styles.monthOption, option.id === monthId && styles.monthOptionSelected]}>
                  <Text
                    style={[
                      styles.monthOptionText,
                      option.id === monthId && styles.monthOptionTextSelected,
                    ]}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      <View onLayout={updateViewportBounds} ref={viewportRef} style={styles.scrollViewport}>
        <MotionRegistry.Provider value={motionRegistry}>
          <ScrollView
            contentContainerStyle={styles.reportContent}
            key={`${monthId}:${instance}`}
            onContentSizeChange={requestMotionCheck}
            onScroll={requestMotionCheck}
            ref={scrollRef}
            scrollEventThrottle={32}
            showsVerticalScrollIndicator={false}>
          <View style={styles.samplePill}>
            <Text style={styles.samplePillText}>예시 데이터</Text>
          </View>
          {report ? (
            <View key={monthId}>
              <VisitSection data={report} reduced={reduced} />
              <DeliverySection data={report} reduced={reduced} />
              <PatternSection data={report} reduced={reduced} />
              <BusySection data={report} reduced={reduced} />
              <ResponseSection data={report} reduced={reduced} />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <LineIcon color={palette.muted} name="report" size={30} />
              </View>
              <Text style={styles.emptyTitle}>아직 리포트가 없어요</Text>
              <Text style={styles.emptyCopy}>
                이 달에는 집계된 예시 데이터가 없어요.{'\n'}다른 월을 선택해 주세요.
              </Text>
            </View>
          )}
          </ScrollView>
        </MotionRegistry.Provider>
      </View>
    </SafeAreaView>
  );
}

function SectionMotion({
  children,
  onActivate,
  reduced,
  title,
  titleStyle,
  trailing,
}: {
  children: (active: boolean) => ReactNode;
  onActivate?: () => void;
  reduced: boolean;
  title: string;
  titleStyle?: StyleProp<TextStyle>;
  trailing?: (active: boolean) => ReactNode;
}) {
  const registry = useContext(MotionRegistry);
  const titleRef = useRef<View>(null);
  const [seen, setSeen] = useState(false);
  const active = reduced || seen;

  const checkVisibility = useCallback(() => {
    if (seen || reduced || !registry) return;
    titleRef.current?.measureInWindow((_x, y) => {
      const bounds = registry.getBounds();
      const viewportHeight = Math.max(1, bounds.bottom - bounds.top);
      const offset = y - bounds.top;
      if (y < bounds.bottom && offset <= viewportHeight * 0.65) {
        setSeen(true);
        onActivate?.();
      }
    });
  }, [onActivate, reduced, registry, seen]);

  useEffect(() => {
    if (!registry) return;
    const unregister = registry.register(checkVisibility);
    registry.requestCheck();
    return unregister;
  }, [checkVisibility, registry]);

  return (
    <>
      <View onLayout={registry?.requestCheck} style={trailing ? styles.dwellHeading : undefined}>
        <View collapsable={false} ref={titleRef} style={trailing ? styles.dwellTitleWrap : undefined}>
          <Text style={titleStyle ?? styles.sectionTitle}>{title}</Text>
        </View>
        {trailing ? trailing(active) : null}
      </View>
      {children(active)}
    </>
  );
}

function VisitSection({
  data,
  reduced,
}: ReportSectionProps) {
  const heroActive = useFirstMotion(reduced, 1000);
  const totalVisits = Math.max(data.totalVisits, 1);
  return (
    <View>
      <View style={[styles.hero, styles.lavenderHero]}>
        <Text style={[styles.eyebrow, styles.purpleText]}>우리 집에 온 방문</Text>
        <Text style={styles.heroTitle}>똑똑, 누가 왔을까?</Text>
        <Text style={styles.heroStatement}>이번 달 방문이</Text>
        <View style={styles.heroMetricRow}>
          <Text style={[styles.giantNumber, styles.purpleText, !reduced && !heroActive && styles.pendingMetric]}>
            <CountUp active={heroActive} reduced={reduced} value={data.totalVisits} />
            <Text style={styles.giantUnit}>번</Text>
          </Text>
          <ObjectMotion active={heroActive} reduced={reduced} style={styles.doorObject} variant="door">
            <Image accessibilityLabel="현관문 오브젝트" resizeMode="contain" source={reportImages.door} style={styles.fillImage} />
          </ObjectMotion>
        </View>
        <Text style={styles.heroStatement}>있었어요.</Text>
        <Text style={[styles.periodCopy, styles.purpleText]}>
          {data.shortMonthLabel} 1일부터 말일까지의 방문이에요.
        </Text>
        <SectionCurve />
      </View>
      <View style={styles.whiteSection}>
        <SectionMotion reduced={reduced} title="어떤 방문이 많았을까?">
          {(active) => (
            <View style={styles.barList}>
              {data.visitTypes.map((item, index) => (
                <View key={item.label} style={styles.barRow}>
                  <Text numberOfLines={2} style={styles.barLabel}>{item.label}</Text>
                  <View style={styles.barTrack}>
                    <AnimatedBar
                      active={active}
                      color={index === 0 ? '#5B2A91' : '#AD8AD0'}
                      delay={index * 85}
                      percent={(item.value / totalVisits) * 100}
                      reduced={reduced}
                    />
                  </View>
                  <Text style={styles.barValue}>{item.value}건</Text>
                </View>
              ))}
            </View>
          )}
        </SectionMotion>
      </View>
    </View>
  );
}

function DeliverySection({
  data,
  reduced,
}: ReportSectionProps) {
  const difference = data.parcels - data.previousParcels;
  const maxParcels = Math.max(data.parcels, data.previousParcels, 1);
  const receiptRate = Math.round((data.registeredReceived / Math.max(data.registeredTotal, 1)) * 100);
  return (
    <View>
      <View style={[styles.hero, styles.heroFlat, styles.peachHero]}>
        <Text style={[styles.eyebrow, styles.brownText]}>택배와 등기</Text>
        <SectionMotion reduced={reduced} title="택배가 더 자주 왔어요" titleStyle={styles.heroTitle}>
          {(active) => (
            <>
              <View style={styles.heroMetricRow}>
                <Text style={[styles.giantNumber, styles.brownText, !reduced && !active && styles.pendingMetric]}>
                  {difference > 0 ? '+' : ''}
                  <CountUp active={active} reduced={reduced} value={Math.abs(difference)} />
                  <Text style={styles.giantUnit}>건</Text>
                </Text>
                <ObjectMotion active={active} reduced={reduced} style={styles.parcelObject} variant="parcel">
                  <Image accessibilityLabel="택배 상자 오브젝트" resizeMode="contain" source={reportImages.parcel} style={styles.fillImage} />
                </ObjectMotion>
              </View>
              <Text style={styles.heroStatement}>지난달보다 늘었어요.</Text>
              <View style={styles.compareList}>
                {[
                  [data.previousMonthLabel, data.previousParcels, '#EFA66D'],
                  [data.shortMonthLabel, data.parcels, '#8D3E2A'],
                ].map(([label, value, color], index) => (
                  <View key={String(label)} style={styles.compareRow}>
                    <Text style={styles.compareLabel}>{label}</Text>
                    <View style={styles.compareTrack}>
                      <AnimatedBar
                        active={active}
                        color={String(color)}
                        delay={80 + index * 130}
                        percent={(Number(value) / maxParcels) * 100}
                        reduced={reduced}
                      />
                    </View>
                    <Text style={styles.compareValue}>{value}건</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </SectionMotion>
      </View>
      <View style={styles.whiteSection}>
        <SectionMotion reduced={reduced} title="이번 달 받은 등기">
          {(active) => (
            <>
              <View style={styles.registeredRow}>
                <Text style={[styles.mediumMetric, styles.brownText]}>
                  {data.registeredTotal}통 중 {data.registeredReceived}통
                </Text>
                <ObjectMotion active={active} reduced={reduced} style={styles.envelopeObject} variant="pop">
                  <Image accessibilityLabel="등기 봉투 오브젝트" resizeMode="contain" source={reportImages.envelope} style={styles.fillImage} />
                </ObjectMotion>
              </View>
              <View style={styles.receiptTrack}>
                <AnimatedBar
                  active={active}
                  color="#E98472"
                  delay={80}
                  percent={receiptRate}
                  reduced={reduced}
                />
              </View>
              <Text style={[styles.rateText, styles.brownText]}>수령률 {receiptRate}%</Text>
            </>
          )}
        </SectionMotion>
      </View>
    </View>
  );
}

function PatternSection({
  data,
  reduced,
}: ReportSectionProps) {
  return (
    <View>
      <View style={[styles.hero, styles.heroFlat, styles.aquaHero]}>
        <Text style={[styles.eyebrow, styles.tealText]}>방문의 패턴</Text>
        <SectionMotion reduced={reduced} title="가스 점검이 왔어요" titleStyle={styles.heroTitle}>
          {(active) => (
            <>
              <View style={styles.heroMetricRow}>
                <Text style={[styles.giantNumber, styles.tealText, !reduced && !active && styles.pendingMetric]}>
                  <CountUp active={active} reduced={reduced} value={data.inspectionVisits} />
                  <Text style={styles.giantUnit}>건</Text>
                </Text>
                <ObjectMotion active={active} reduced={reduced} style={styles.wrenchObject} variant="pop">
                  <Image accessibilityLabel="점검 공구 오브젝트" resizeMode="contain" source={reportImages.wrench} style={styles.fillImage} />
                </ObjectMotion>
              </View>
              <Text style={styles.heroStatement}>{visitTitles.inspection}</Text>
              <View style={styles.unknownCard}>
                <View>
                  <Text style={styles.unknownLabel}>{visitTitles.repair}</Text>
                  <Text style={styles.unknownCopy}>방문 기록과 같은 유형으로 집계했어요.</Text>
                </View>
                <Text style={[styles.unknownValue, styles.tealText]}>{data.repairVisits}건</Text>
              </View>
              <View style={[styles.unknownCard, styles.unknownCardFollow]}>
                <View>
                  <Text style={styles.unknownLabel}>방문 목적 미확인</Text>
                  <Text style={styles.unknownCopy}>유형과 별도로 집계한 기록</Text>
                </View>
                <Text style={[styles.unknownValue, styles.tealText]}>{data.unconfirmedVisits}건</Text>
              </View>
            </>
          )}
        </SectionMotion>
      </View>
      <View style={styles.whiteSection}>
        <SectionMotion reduced={reduced} title="언제 많이 찾아왔을까?">
          {() => (
            <>
              <View style={styles.patternCard}>
                <Text style={styles.patternLabel}>방문이 가장 많은 요일</Text>
                <Text style={[styles.patternValue, styles.tealText]}>{data.busiestWeekday}</Text>
              </View>
              <View style={[styles.patternCard, styles.patternCardLavender]}>
                <Text style={styles.patternLabel}>방문이 가장 많은 시간대</Text>
                <Text style={[styles.patternValue, styles.tealText]}>{data.busiestTime}</Text>
              </View>
            </>
          )}
        </SectionMotion>
      </View>
    </View>
  );
}

function BusySection({
  data,
  reduced,
}: ReportSectionProps) {
  return (
    <View>
      <View style={[styles.hero, styles.heroFlat, styles.pinkHero]}>
        <Text style={[styles.eyebrow, styles.roseText]}>바쁜 날과 외출한 날</Text>
        <SectionMotion reduced={reduced} title="가장 바빴던 하루" titleStyle={styles.heroTitle}>
          {(active) => (
            <>
              <View style={styles.heroMetricRow}>
                <Text style={[styles.dateMetric, styles.roseText]}>{data.busiestDateNumber}</Text>
                <ObjectMotion active={active} reduced={reduced} style={styles.calendarObject} variant="calendar">
                  <Image accessibilityLabel="달력 오브젝트" resizeMode="contain" source={reportImages.calendar} style={styles.fillImage} />
                </ObjectMotion>
              </View>
              <Text style={styles.heroStatement}>{data.busiestDateLabel}</Text>
              <Text style={[styles.periodCopy, styles.roseText]}>
                이날 하루에 방문이 {data.busiestVisits}번 있었어요.
              </Text>
            </>
          )}
        </SectionMotion>
      </View>
      <View style={styles.whiteSection}>
        <SectionMotion reduced={reduced} title="집을 비운 사이">
          {(active) => (
            <>
              <View style={styles.awayMetricRow}>
                <View>
                  <Text style={[styles.mediumMetric, styles.roseText]}>{data.awayVisits}번</Text>
                  <Text style={styles.awayCopy}>외출 중 방문이 있었어요.</Text>
                </View>
                <ObjectMotion active={active} reduced={reduced} style={styles.keysObject} variant="pop">
                  <Image accessibilityLabel="열쇠 오브젝트" resizeMode="contain" source={reportImages.keys} style={styles.fillImage} />
                </ObjectMotion>
              </View>
              <View style={styles.divider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>그중 누고가 대신 응대한 방문</Text>
                <Text style={[styles.summaryValue, styles.roseText]}>{data.handledAwayVisits}건</Text>
              </View>
            </>
          )}
        </SectionMotion>
      </View>
    </View>
  );
}

function ResponseSection({
  data,
  reduced,
}: ReportSectionProps) {
  const [responseSeen, setResponseSeen] = useState(false);
  const activateResponse = useCallback(() => setResponseSeen(true), []);
  const responseActive = reduced || responseSeen;

  return (
    <View>
      <View style={[styles.hero, styles.mintHero]}>
        <Text style={[styles.eyebrow, styles.deepTealText]}>누고와 보낸 시간</Text>
        <SectionMotion
          onActivate={activateResponse}
          reduced={reduced}
          title="누고가 혼자 마친 응대"
          titleStyle={styles.heroTitle}>
          {(active) => (
            <>
              <View style={styles.responseVisualRow}>
                <SegmentRing active={active} data={data} reduced={reduced} />
                <View style={styles.bubbleStage}>
                  <ObjectMotion active={active} delay={140} reduced={reduced} style={styles.purpleBubble} variant="bubble">
                    <Image accessibilityLabel="보라색 말풍선 오브젝트" resizeMode="contain" source={reportImages.bubblePurple} style={styles.fillImage} />
                  </ObjectMotion>
                  <ObjectMotion active={active} delay={260} reduced={reduced} style={styles.mintBubble} variant="bubble">
                    <Image accessibilityLabel="민트색 말풍선 오브젝트" resizeMode="contain" source={reportImages.bubbleMint} style={styles.fillImage} />
                  </ObjectMotion>
                </View>
              </View>
              <Reveal active={responseActive} delay={1020} reduced={reduced} style={styles.responseDetails}>
                <View style={styles.legendRow}>
                  <LegendDot color="#0D6255" label={`누고 단독 ${data.soloResponses}건`} />
                  <LegendDot color="#B786D3" label={`직접 개입 ${data.interventionResponses}건`} />
                </View>
                <View style={styles.timeCard}>
                  <View style={styles.timeColumn}>
                    <Text style={styles.timeLabel}>절약한 시간</Text>
                    <Text style={[styles.timeValue, styles.deepTealText]}>약 {data.savedMinutes}분</Text>
                  </View>
                  <View style={styles.timeDivider} />
                  <View style={styles.timeColumn}>
                    <Text style={styles.timeLabel}>총 응대</Text>
                    <Text style={[styles.timeValue, styles.deepTealText]}>{data.responseMinutes}분</Text>
                  </View>
                </View>
                <Text style={styles.estimateCopy}>
                  단독 응대 {data.soloResponses}건 × 건당 2분으로 추정했어요.
                </Text>
              </Reveal>
            </>
          )}
        </SectionMotion>
        <SectionCurve />
      </View>
      <View style={styles.whiteSection}>
        <SectionMotion
          reduced={reduced}
          title="방문자가 현관 앞에 머문 시간"
          titleStyle={[styles.sectionTitle, styles.dwellTitle]}
          trailing={(active) => (
            <ObjectMotion active={active} reduced={reduced} style={styles.stopwatchObject} variant="pop">
              <Image accessibilityLabel="스톱워치 오브젝트" resizeMode="contain" source={reportImages.stopwatch} style={styles.fillImage} />
            </ObjectMotion>
          )}>
          {() => (
            <>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>방문자 평균 체류 시간</Text>
                <Text style={[styles.summaryValue, styles.deepTealText]}>{data.averageStaySeconds}초</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>2분 이상 머문 방문</Text>
                <Text style={[styles.summaryValue, styles.deepTealText]}>{data.longStayVisits}건</Text>
              </View>
              <Text style={styles.footnote}>움직임 시작부터 종료까지의 기록이에요.</Text>
            </>
          )}
        </SectionMotion>
      </View>
    </View>
  );
}

function SegmentRing({
  active,
  data,
  reduced,
}: {
  active: boolean;
  data: MonthlyReportData;
  reduced: boolean;
}) {
  const total = Math.max(data.totalResponses, 1);
  const [animatedSegments, setAnimatedSegments] = useState(0);
  const visibleSegments = reduced ? total : animatedSegments;
  const targetRate = Math.round((data.soloResponses / total) * 100);
  const shownRate = reduced ? targetRate : Math.round((targetRate * visibleSegments) / total);

  useEffect(() => {
    if (!active && !reduced) return;
    if (reduced) return;
    let current = 0;
    const timer = setInterval(() => {
      current += 1;
      setAnimatedSegments(Math.min(current, total));
      if (current >= total) clearInterval(timer);
    }, Math.max(40, Math.round(1000 / total)));
    return () => clearInterval(timer);
  }, [active, reduced, total]);

  const slice = 360 / total;
  const gap = Math.min(5, slice * 0.28);
  return (
    <View style={styles.ringWrap}>
      <Svg height={184} viewBox="0 0 184 184" width={184}>
        {Array.from({ length: total }, (_, index) => {
          const start = -90 + index * slice + gap / 2;
          const end = -90 + (index + 1) * slice - gap / 2;
          const color = index < data.soloResponses ? '#0D6255' : '#B786D3';
          return (
            <Path
              d={describeArc(92, 92, 76, start, end)}
              fill="none"
              key={index}
              stroke={index < visibleSegments ? color : 'rgba(255,255,255,0.42)'}
              strokeLinecap="butt"
              strokeWidth={12}
            />
          );
        })}
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={[styles.ringPercent, styles.deepTealText]}>{shownRate}%</Text>
        <Text style={styles.ringCaption}>완료된 응대 {data.totalResponses}건 중</Text>
      </View>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function SectionCurve() {
  return (
    <Svg
      height={36}
      preserveAspectRatio="none"
      style={[styles.sectionCurve, styles.noPointerEvents]}
      viewBox="0 0 390 36"
      width="100%">
      <Path d="M0 21 Q195 -7 390 21 V36 H0 Z" fill="#FFFDFC" />
    </Svg>
  );
}

function polarToCartesian(cx: number, cy: number, radius: number, angle: number) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

interface ReportSectionProps {
  data: MonthlyReportData;
  reduced: boolean;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    width: '100%',
    height: '100%',
    minHeight: 0,
    overflow: 'hidden',
    backgroundColor: '#FFFDFC',
  },
  header: {
    zIndex: 20,
    minHeight: 68,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFDFC',
    borderBottomWidth: 1,
    borderBottomColor: '#F2EEF2',
  },
  backButton: { width: 30, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: { flex: 1, color: palette.ink, fontFamily, fontSize: 20, fontWeight: '800' },
  monthPickerWrap: { position: 'relative' },
  monthButton: {
    minWidth: 134,
    minHeight: 42,
    borderRadius: 999,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0ECF2',
  },
  monthButtonText: { color: palette.ink, fontFamily, fontSize: 13, fontWeight: '700' },
  monthChevron: { color: palette.ink, fontSize: 14, fontWeight: '700' },
  monthMenu: {
    position: 'absolute',
    top: 48,
    right: 0,
    width: 154,
    padding: 5,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEE9F0',
    shadowColor: '#2A1D3D',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  monthOption: { minHeight: 42, borderRadius: 12, justifyContent: 'center', paddingHorizontal: 12 },
  monthOptionSelected: { backgroundColor: '#F0E9FA' },
  monthOptionText: { color: palette.ink, fontFamily, fontSize: 13, fontWeight: '600' },
  monthOptionTextSelected: { color: '#5B2A91', fontWeight: '800' },
  scrollViewport: { flex: 1, minHeight: 0, overflow: 'hidden', backgroundColor: '#FFFDFC' },
  reportContent: { flexGrow: 1, backgroundColor: '#FFFDFC', paddingBottom: 28 },
  samplePill: {
    alignSelf: 'flex-start',
    marginLeft: 24,
    marginVertical: 12,
    borderRadius: 999,
    backgroundColor: '#F0EEF6',
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  samplePillText: { color: '#716B7D', fontFamily, fontSize: 11, fontWeight: '700' },
  hero: { position: 'relative', overflow: 'hidden', paddingHorizontal: 24, paddingTop: 32, paddingBottom: 54 },
  heroFlat: { paddingBottom: 38 },
  lavenderHero: { backgroundColor: '#E4D2FA' },
  peachHero: { backgroundColor: '#FFDDBE' },
  aquaHero: { backgroundColor: '#CDEFF1' },
  pinkHero: { backgroundColor: '#FFD9D3' },
  mintHero: { backgroundColor: '#CFF1E5' },
  sectionCurve: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
  },
  noPointerEvents: { pointerEvents: 'none' },
  eyebrow: { fontFamily, fontSize: 14, fontWeight: '800', marginBottom: 18 },
  heroTitle: { color: '#25233E', fontFamily, fontSize: 29, fontWeight: '800', letterSpacing: -0.8, lineHeight: 37 },
  heroMetricRow: {
    minHeight: 158,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  giantNumber: { fontFamily, fontSize: 72, fontWeight: '800', letterSpacing: -2 },
  giantUnit: { fontSize: 25, letterSpacing: -0.5 },
  dateMetric: { fontFamily, fontSize: 62, fontWeight: '800', letterSpacing: -2 },
  heroStatement: { color: '#27243D', fontFamily, fontSize: 17, fontWeight: '800', marginTop: 8 },
  periodCopy: { fontFamily, fontSize: 14, fontWeight: '600', marginTop: 62 },
  purpleText: { color: '#5B2A91' },
  brownText: { color: '#873A27' },
  tealText: { color: '#226D7D' },
  roseText: { color: '#943E59' },
  deepTealText: { color: '#0D6255' },
  doorObject: { width: 142, height: 158, marginRight: -2 },
  parcelObject: { width: 154, height: 140, marginRight: -6 },
  envelopeObject: { width: 126, height: 104 },
  wrenchObject: { width: 146, height: 142, marginRight: -4 },
  calendarObject: { width: 150, height: 148, marginRight: -4 },
  keysObject: { width: 132, height: 126 },
  stopwatchObject: { width: 68, height: 68 },
  fillMotion: { width: '100%', height: '100%' },
  fillImage: { width: '100%', height: '100%' },
  whiteSection: { paddingHorizontal: 24, paddingTop: 28, paddingBottom: 46, backgroundColor: '#FFFDFC' },
  sectionTitle: { color: '#25233E', fontFamily, fontSize: 27, fontWeight: '800', letterSpacing: -0.7, lineHeight: 35 },
  barList: { gap: 20, marginTop: 34 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 102, color: '#29263D', fontFamily, fontSize: 13, fontWeight: '700', lineHeight: 17 },
  pendingMetric: { opacity: 0 },
  barTrack: { flex: 1, height: 10, borderRadius: 999, overflow: 'hidden', backgroundColor: '#EFE9F3' },
  barValue: { width: 42, color: '#29263D', fontFamily, fontSize: 15, fontWeight: '800', textAlign: 'right' },
  compareList: { gap: 18, marginTop: 42 },
  compareRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  compareLabel: { width: 46, color: '#29263D', fontFamily, fontSize: 14, fontWeight: '800' },
  compareTrack: { flex: 1, height: 10, borderRadius: 999, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.68)' },
  compareValue: { width: 42, color: '#873A27', fontFamily, fontSize: 14, fontWeight: '800', textAlign: 'right' },
  registeredRow: { minHeight: 170, marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mediumMetric: { fontFamily, fontSize: 38, fontWeight: '800', letterSpacing: -1 },
  receiptTrack: { height: 16, borderRadius: 999, overflow: 'hidden', backgroundColor: '#F4E8DE' },
  rateText: { marginTop: 16, fontFamily, fontSize: 16, fontWeight: '800', textAlign: 'right' },
  unknownCard: {
    marginTop: 20,
    minHeight: 74,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.7)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unknownLabel: { color: '#29263D', fontFamily, fontSize: 15, fontWeight: '800' },
  unknownCopy: { color: '#747386', fontFamily, fontSize: 12, fontWeight: '500', marginTop: 5 },
  unknownValue: { fontFamily, fontSize: 29, fontWeight: '800' },
  unknownCardFollow: { marginTop: 12 },
  patternCard: { marginTop: 24, borderRadius: 22, backgroundColor: '#E7F5F4', padding: 18 },
  patternCardLavender: { marginTop: 14, backgroundColor: '#EEEDFA' },
  patternLabel: { color: '#747386', fontFamily, fontSize: 13, fontWeight: '500' },
  patternValue: { fontFamily, fontSize: 30, fontWeight: '800', marginTop: 8 },
  awayMetricRow: { minHeight: 178, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  awayCopy: { color: '#29263D', fontFamily, fontSize: 14, fontWeight: '600', marginTop: 14 },
  divider: { height: 1, backgroundColor: '#E9E3E7' },
  summaryRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 },
  summaryLabel: { flex: 1, color: '#29263D', fontFamily, fontSize: 14, fontWeight: '700' },
  summaryValue: { fontFamily, fontSize: 27, fontWeight: '800' },
  responseVisualRow: {
    minHeight: 218,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ringWrap: { width: 184, height: 184, alignItems: 'center', justifyContent: 'center' },
  ringCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ringPercent: { fontFamily, fontSize: 45, fontWeight: '800', letterSpacing: -1.5 },
  ringCaption: { color: '#31554E', fontFamily, fontSize: 11, fontWeight: '600', marginTop: 4 },
  bubbleStage: { width: 114, height: 166, marginRight: -2 },
  purpleBubble: { position: 'absolute', width: 102, height: 94, top: 12, left: 0, zIndex: 2 },
  mintBubble: { position: 'absolute', width: 96, height: 90, top: 70, right: -2 },
  responseDetails: { marginTop: 6 },
  legendRow: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  legendDot: { width: 10, height: 10, borderRadius: 999 },
  legendText: { color: '#174E46', fontFamily, fontSize: 13, fontWeight: '800' },
  timeCard: {
    minHeight: 92,
    marginTop: 28,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.7)',
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeColumn: { flex: 1 },
  timeLabel: { color: '#31554E', fontFamily, fontSize: 12, fontWeight: '700' },
  timeValue: { fontFamily, fontSize: 28, fontWeight: '800', marginTop: 6 },
  timeDivider: { width: 1, height: 48, marginHorizontal: 18, backgroundColor: '#B9DDD3' },
  estimateCopy: { color: '#526D67', fontFamily, fontSize: 11, fontWeight: '500', marginTop: 13 },
  dwellHeading: { minHeight: 82, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  dwellTitleWrap: { flex: 1 },
  dwellTitle: { flex: 1, fontSize: 22, lineHeight: 29 },
  footnote: { color: '#797785', fontFamily, fontSize: 11, fontWeight: '500', marginTop: 16 },
  emptyState: { flex: 1, minHeight: 540, alignItems: 'center', justifyContent: 'center', padding: 28 },
  emptyIcon: { width: 64, height: 64, borderRadius: 24, backgroundColor: '#F0EEF6', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: palette.ink, fontFamily, fontSize: 22, fontWeight: '800', marginTop: 18 },
  emptyCopy: { color: palette.muted, fontFamily, fontSize: 14, fontWeight: '500', lineHeight: 21, textAlign: 'center', marginTop: 8 },
  pressed: { opacity: 0.68 },
});
