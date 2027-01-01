import { Card, CardBody, Text, chakra, Box } from "@chakra-ui/react";
import { range } from "lodash";
import { filter, sum, summarize, tidy, groupBy, map } from "@tidyjs/tidy";
import { useMemo } from "react";
import BarChartCenterAxis from "../../custom-graphs/BarChartCenterAxis";
import VisHeader from "../../VisHeader";
import getOnExport from "../../../utils/chartExport";
import NoDataCard from "../../NoDataCard";
import {
  BeneficiaryDemographics,
  BeneficiaryDemographicsResult,
} from "../../../../../graphql/types";
import { HUMAN_GENDER_COLORS } from "../../../data/colors";
import { useTranslation } from "react-i18next";

export interface IDemographicFact {
  createdOn: Date;
  age: number;
  count: number;
  gender: string;
}

export interface ITag {
  id: string;
  name: string;
}

export interface IDemographicCube {
  facts: IDemographicFact[];
  dimensions: {
    tag: ITag[];
  };
}

interface IDemographicChartProps {
  demographics: Partial<BeneficiaryDemographics>;
  width: string;
  height: string;
}

const heading = "Beneficiaries by Age and Gender";

export default function DemographicPyramid({
  demographics,
  width,
  height,
}: IDemographicChartProps) {
  const { t } = useTranslation();
  const onExport = getOnExport(BarChartCenterAxis);

  const prepareFactsForGraph = () => {
    const dataXr = tidy(
      demographics?.facts as BeneficiaryDemographicsResult[],
      filter((value) => value.gender === "Male" && value.age !== null),
      groupBy("age", [summarize({ count: sum("count") })]),
      map((value) => ({ x: value.count, y: value.age! })),
    );

    const dataXl = tidy(
      demographics?.facts as BeneficiaryDemographicsResult[],
      filter((value) => value.gender === "Female" && value.age !== null),
      groupBy("age", [summarize({ count: sum("count") })]),
      map((value) => ({ x: value.count, y: value.age! })),
    );

    return [dataXr, dataXl];
  };

  const prepareFactsForText = () => {
    const totalCount = tidy(
      demographics?.facts as BeneficiaryDemographicsResult[],
      summarize({ total: sum("count") }),
    )[0].total;

    const maleCount = tidy(
      demographics?.facts as BeneficiaryDemographicsResult[],
      filter((value) => value.gender === "Male"),
      summarize({ total: sum("count") }),
    )[0].total;

    const femaleCount = tidy(
      demographics?.facts as BeneficiaryDemographicsResult[],
      filter((value) => value.gender === "Female"),
      summarize({ total: sum("count") }),
    )[0].total;

    const diverseCount = tidy(
      demographics?.facts as BeneficiaryDemographicsResult[],
      filter((value) => value.gender === "Diverse"),
      summarize({ total: sum("count") }),
    )[0].total;

    const ageNullCount = tidy(
      demographics?.facts as BeneficiaryDemographicsResult[],
      filter((value) => value.age === null),
      summarize({ total: sum("count") }),
    )[0].total;

    const ageNullOrDiverseCount = tidy(
      demographics?.facts as BeneficiaryDemographicsResult[],
      filter((value) => value.age === null || value.gender === "Diverse"),
      summarize({ total: sum("count") }),
    )[0].total;

    return [totalCount, maleCount, femaleCount, diverseCount, ageNullCount, ageNullOrDiverseCount];
  };

  const [dataXr, dataXl] = useMemo(prepareFactsForGraph, [demographics?.facts]);

  const [totalCount, maleCount, femaleCount, diverseCount, ageNullCount, ageNullOrDiverseCount] =
    useMemo(prepareFactsForText, [demographics?.facts]);

  const beneficiariesRegistrationsText = (
    <Text as="div">
      {t("thereWere", "There were")} <chakra.span as="b">{totalCount}</chakra.span>{" "}
      {t("beneficiariesRegisteredInTotal", "beneficiaries registered in total,")}{" "}
      <chakra.span as="b">{maleCount}</chakra.span> {t("wereMaleAnd", "were male and")}{" "}
      <chakra.span as="b">{femaleCount}</chakra.span> {t("wereFemale", "were female.")}
      {ageNullOrDiverseCount ? (
        <chakra.span>
          <br />
          <br />
          <chakra.span as="b">{ageNullOrDiverseCount}</chakra.span>{" "}
          {t(
            "ofTheseBeneficiariesAreNotShownInThe",
            "of these beneficiaries are not shown in the graph:",
          )}
          <br />
          <Box as="ul" listStylePosition="inside">
            {ageNullCount ? (
              <chakra.span ml="4" as="li">
                <chakra.span as="b">{ageNullCount}</chakra.span>{" "}
                {t("peopleAreMissingADateOfBirth", {
                  defaultValue_one: "person is missing a date of birth.",
                  defaultValue_other: "people are missing a date of birth.",
                  count: ageNullCount,
                })}
              </chakra.span>
            ) : (
              ""
            )}
            {diverseCount ? (
              <chakra.span ml="4" as="li">
                <chakra.span as="b">{diverseCount}</chakra.span>{" "}
                {t("peopleHaveAnUnknownGender", {
                  defaultValue_one: "person has an unknown gender.",
                  defaultValue_other: "people have an unknown gender.",
                  count: diverseCount,
                })}
              </chakra.span>
            ) : (
              ""
            )}
          </Box>
        </chakra.span>
      ) : (
        ""
      )}
    </Text>
  );

  if (dataXr.length === 0 && dataXl.length === 0) {
    if (totalCount === 0) {
      return <NoDataCard header={heading} />;
    }
    return beneficiariesRegistrationsText;
  }

  const maxAge: number =
    demographics?.facts!.reduce((acc: number, current: BeneficiaryDemographicsResult) => {
      if (!current!.age) return acc;
      if (current!.age > acc) return current!.age;
      return acc;
    }, 0) ?? 100;

  const chartProps = {
    labelY: "Age",
    labelXr: "Male",
    labelXl: "Female",
    dataY: range(-1, maxAge + 2),
    dataXr,
    dataXl,
    width,
    height,
    background: "#ffffff",
    colorBarLeft: HUMAN_GENDER_COLORS["Female"],
    colorBarRight: HUMAN_GENDER_COLORS["Male"],
    visId: "preview-demographic",
    settings: {
      hideZeroY: false,
    },
  };

  return (
    <Card>
      <VisHeader
        heading={heading}
        onExport={onExport}
        chartProps={chartProps}
        defaultHeight={800}
        defaultWidth={600}
      />
      <CardBody>
        {beneficiariesRegistrationsText}
        <BarChartCenterAxis {...chartProps} />
      </CardBody>
    </Card>
  );
}
