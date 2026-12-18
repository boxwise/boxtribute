import { Box, Card, CardBody, HStack, Text, Wrap, WrapItem } from "@chakra-ui/react";
import { LineSeries } from "@nivo/line";
import { filter, groupBy, map, summarize, sum, tidy } from "@tidyjs/tidy";
import { eachMonthOfInterval, format, subMonths } from "date-fns";
import { useMemo } from "react";
import { MovedBoxes, MovedBoxesResult } from "../../../../../graphql/types";
import LineChart from "../../nivo/LineChart";
import NoDataCard from "../../NoDataCard";
import VisHeader from "../../VisHeader";
import getOnExport from "../../../utils/chartExport";
import type { BoxesOrItemsCount, MovementDirection } from "../../../utils/dashboardFilters";
import { SHIPMENT_PARTNER_COLORS } from "../../../data/colors";
import { useTranslation } from "react-i18next";

interface ShipmentsOverTimeChartProps {
  movedBoxes: Partial<MovedBoxes>;
  boxesOrItems: BoxesOrItemsCount;
  direction: MovementDirection;
}

export default function ShipmentsOverTimeChart({
  movedBoxes,
  boxesOrItems,
  direction,
}: ShipmentsOverTimeChartProps) {
  const { t } = useTranslation();
  const onExport = getOnExport(LineChart);
  const heading = t("valShipmentsOverTime", "{{val}} Shipments over Time", {
    val: direction === "out" ? t("outgoing", "Outgoing") : t("incoming", "Incoming"),
  });

  const { chartData, colors } = useMemo(() => {
    const months = eachMonthOfInterval({
      start: subMonths(new Date(), 11),
      end: new Date(),
    }).map((month) => format(month, "yyyy-MM"));
    const monthSet = new Set(months);
    const facts = (movedBoxes?.facts ?? []) as MovedBoxesResult[];
    const targetTypes = new Map(
      (movedBoxes?.dimensions?.target ?? [])
        .filter((target): target is NonNullable<typeof target> => target !== null)
        .map((target) => [target.id, target.type]),
    );

    const targetNames = new Map(
      (movedBoxes?.dimensions?.target ?? [])
        .filter((target): target is NonNullable<typeof target> => target !== null)
        .map((target) => [target.id, target.name]),
    );

    const groupedFacts = tidy(
      facts,
      map((fact) => ({
        ...fact,
        targetType: targetTypes.get(fact.targetId) ?? null,
      })),
      filter((fact) =>
        direction === "out"
          ? fact.targetType === "OutgoingShipment" ||
            (fact.targetType === "OutgoingLocation" && fact.boxesCount > 0)
          : fact.targetType === "IncomingShipment",
      ),
      map((fact) => ({
        ...fact,
        month: format(new Date(fact.movedOn), "yyyy-MM"),
        targetLabel:
          fact.targetType === "OutgoingLocation"
            ? (targetNames.get(fact.targetId) ?? "Unknown")
            : (fact.organisationName ?? "Unknown"),
        chartValue: Math.abs(fact[boxesOrItems] ?? 0),
      })),
      filter((fact) => monthSet.has(fact.month)),
      groupBy(["targetLabel", "month"], [summarize({ value: sum("chartValue") })]),
    ) as Array<{ targetLabel: string; month: string; value: number }>;

    const targetLabels = Array.from(new Set(groupedFacts.map((fact) => fact.targetLabel))).sort(
      (left, right) => left.localeCompare(right),
    );

    const valueLookup = new Map(
      groupedFacts.map((fact) => [`${fact.targetLabel}::${fact.month}`, fact.value]),
    );

    const data = targetLabels.map((targetLabel) => ({
      id: targetLabel,
      data: months.map((month) => ({
        x: month,
        y: valueLookup.get(`${targetLabel}::${month}`) ?? 0,
      })),
    })) as LineSeries[];

    return {
      chartData: data,
      colors: targetLabels.map(
        (_, index) => SHIPMENT_PARTNER_COLORS[index % SHIPMENT_PARTNER_COLORS.length],
      ),
    };
  }, [movedBoxes, boxesOrItems, direction]);

  const chartProps = {
    data: chartData,
    width: "100%",
    height: "300px",
    colors,
  };

  if (chartData.length === 0) {
    return <NoDataCard header={heading} />;
  }

  return (
    <Card overflow="auto">
      <VisHeader
        onExport={onExport}
        defaultHeight={400}
        defaultWidth={800}
        heading={heading}
        chartProps={chartProps}
      />
      <CardBody>
        <LineChart {...chartProps} animate />
        <Wrap mt={4} spacing={4}>
          {chartData.map((series, index) => (
            <WrapItem key={series.id}>
              <HStack spacing={2}>
                <Box w="12px" h="12px" backgroundColor={colors[index]} borderRadius="sm" />
                <Text>{String(series.id)}</Text>
              </HStack>
            </WrapItem>
          ))}
        </Wrap>
      </CardBody>
    </Card>
  );
}
