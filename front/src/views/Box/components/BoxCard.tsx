import { EditIcon, AddIcon, MinusIcon } from "@chakra-ui/icons";
import {
  Box,
  Text,
  ButtonGroup,
  Divider,
  Flex,
  FormLabel,
  Heading,
  HStack,
  IconButton,
  List,
  ListItem,
  Spacer,
  Stack,
  Switch,
  Tag,
  TagLabel,
  Tooltip,
  Wrap,
  WrapItem,
  SkeletonCircle,
  SkeletonText,
  Icon,
} from "@chakra-ui/react";
import { MdHistory } from "react-icons/md";
import { NavLink } from "react-router-dom";
import { colorIsBright, formatWeight, formatMonetaryValue } from "utils/helpers";
import { Style } from "victory";
import HistoryEntries from "./HistoryEntries";
import { BoxByLabelIdentifier } from "queries/types";
import { RiQrCodeLine } from "react-icons/ri";
import { useAuthorization } from "hooks/useAuthorization";
import { useTranslation } from "react-i18next";

export interface IBoxCardProps {
  boxData: BoxByLabelIdentifier;
  boxInTransit: boolean;
  onHistoryOpen: () => void;
  onPlusOpen: () => void;
  onMinusOpen: () => void;
  onStateChange: (boxState: string) => void;
  isLoading: boolean;
}

function BoxCard({
  boxData,
  boxInTransit,
  onHistoryOpen,
  onPlusOpen,
  onMinusOpen,
  onStateChange,
  isLoading,
}: IBoxCardProps) {
  const { t } = useTranslation();
  const statusColor = (value) => {
    let color;
    if (value === "Lost" || value === "Scrap" || value === "NotDelivered") {
      color = "#EB404A";
    } else {
      color = "#0CA789";
    }
    return color;
  };

  const authorize = useAuthorization();
  const showWeightAndValue = authorize({ minBeta: 7 });
  const hasTag = !!boxData?.tags?.length;

  const product =
    boxData?.state === "Receiving" ? boxData?.shipmentDetail?.sourceProduct : boxData?.product;

  const numberOfItems =
    boxData?.state === "Receiving"
      ? boxData?.shipmentDetail?.sourceQuantity
      : boxData?.numberOfItems;

  const size = boxData?.state === "Receiving" ? boxData?.shipmentDetail?.sourceSize : boxData?.size;
  const printLabelUrl = `${import.meta.env.FRONT_OLD_APP_BASE_URL}/pdf/qr.php?label=${boxData?.id}`;

  return (
    <Box border="2px" pb={2} backgroundColor="brandYellow.100" w="100%">
      <Wrap pt={2} pb={hasTag ? 2 : 0} px={4} alignItems="center">
        <WrapItem>
          <Heading fontWeight="bold" as="h2" data-testid="box-header">
            {t("box2", "Box")} {boxData?.labelIdentifier}
          </Heading>
        </WrapItem>
        {boxData?.qrCode && (
          <WrapItem pt={2}>
            <a href={printLabelUrl} target="_blank" rel="noopener noreferrer">
              <IconButton
                aria-label={t("printLabel", "Print label")}
                borderRadius="5"
                size="s"
                icon={<RiQrCodeLine size={24} />}
                border="2px"
                isDisabled={isLoading}
              />
            </a>
          </WrapItem>
        )}
        <Spacer />
        <WrapItem>
          <NavLink to="edit">
            <IconButton
              aria-label={t("editBox", "Edit box")}
              borderRadius="0"
              icon={<EditIcon h={6} w={6} />}
              border="2px"
              isDisabled={
                isLoading ||
                "Lost" === boxData?.state ||
                "Scrap" === boxData?.state ||
                "NotDelivered" === boxData?.state ||
                boxInTransit ||
                !!boxData?.deletedOn
              }
            />
          </NavLink>
        </WrapItem>
      </Wrap>
      {boxData?.tags !== undefined && (
        <Flex pb={2} px={4} direction="row">
          <HStack spacing={1} data-testid="box-tags">
            {boxData.tags?.map((tag) => (
              <Tag
                key={tag.id}
                bg={Style.toTransformString(tag.color)}
                color={colorIsBright(tag.color) ? "black" : "white"}
              >
                <TagLabel>{tag.name}</TagLabel>
              </Tag>
            ))}
          </HStack>
        </Flex>
      )}

      <Flex data-testid="box-subheader" pb={2} pt={hasTag ? 2 : 0} px={4} direction="row">
        <Text fontWeight="bold">{t("status3", "Status: ")}</Text>
        <Text fontWeight="bold" data-testid="box-state" color={statusColor(boxData?.state)}>
          {boxData?.state}
        </Text>
      </Flex>

      <Divider />
      <Stack py={2} px={4}>
        <Flex>
          <Heading as="h3" fontSize="xl" data-testid="boxview-number-items">
            {numberOfItems}x {product?.name}
          </Heading>

          <Spacer />
          <ButtonGroup gap="1">
            <Box alignContent="flex-end" marginLeft={2}>
              <Tooltip
                hasArrow
                shouldWrapChildren
                mt="3"
                label={t("addItems", "add items")}
                aria-label={t("aTooltip", "A tooltip")}
              >
                <IconButton
                  onClick={onPlusOpen}
                  isDisabled={
                    "Lost" === boxData?.state ||
                    "Scrap" === boxData?.state ||
                    "NotDelivered" === boxData?.state ||
                    boxInTransit ||
                    isLoading ||
                    !!boxData?.deletedOn
                  }
                  size="sm"
                  border="2px"
                  isRound
                  borderRadius="0"
                  aria-label={t("searchDatabase", "Search database")}
                  icon={<AddIcon />}
                  data-testid="increase-items"
                />
              </Tooltip>
            </Box>
            <Box alignContent="flex-end" marginRight={1}>
              <Tooltip
                hasArrow
                label={t("removeItems", "remove items")}
                shouldWrapChildren
                mt="3"
                aria-label={t("aTooltip", "A tooltip")}
              >
                <IconButton
                  onClick={onMinusOpen}
                  border="2px"
                  size="sm"
                  isDisabled={
                    "Lost" === boxData?.state ||
                    "Scrap" === boxData?.state ||
                    "NotDelivered" === boxData?.state ||
                    boxInTransit ||
                    isLoading ||
                    !!boxData?.deletedOn
                  }
                  borderRadius="0"
                  isRound
                  aria-label={t("searchDatabase", "Search database")}
                  icon={<MinusIcon />}
                  data-testid="decrease-items"
                />
              </Tooltip>
            </Box>
          </ButtonGroup>
        </Flex>
      </Stack>

      <Spacer />
      <Flex py={2} px={4} direction="row">
        <List spacing={1}>
          <ListItem>
            <Flex alignContent="center">
              <Text fontWeight="bold">
                {t("size2", "Size:")} {size?.label}
              </Text>
            </Flex>
          </ListItem>
          {product?.gender !== "none" && (
            <ListItem>
              <Flex direction="row">
                <Text fontWeight="bold">
                  {t("gender2", "Gender:")} <b>{product?.gender}</b>
                </Text>
              </Flex>
            </ListItem>
          )}
          {showWeightAndValue && boxData?.weight != null && (
            <ListItem>
              <Flex direction="row">
                <Text fontWeight="bold">
                  {t("weight2", "Weight:")}{" "}
                  <b>{formatWeight(boxData.weight, boxData.weightDisplayUnit?.symbol ?? null)}</b>
                </Text>
              </Flex>
            </ListItem>
          )}
          {showWeightAndValue && boxData?.monetaryValue != null && (
            <ListItem>
              <Flex direction="row">
                <Text fontWeight="bold">
                  {t("value3", "Value:")}{" "}
                  <b>
                    {formatMonetaryValue(
                      boxData.monetaryValue,
                      boxData.location?.base?.monetaryCurrencyCode ?? null,
                    )}
                  </b>
                </Text>
              </Flex>
            </ListItem>
          )}

          {boxData?.comment !== "" && boxData?.comment !== null && (
            <ListItem>
              <Flex direction="row">
                <Text>
                  <b>{t("comment2", "Comment:")} </b>
                  {boxData?.comment}
                </Text>
              </Flex>
            </ListItem>
          )}
        </List>
      </Flex>

      <Divider />
      <Stack py={2} px={4} alignContent="center">
        <Flex alignContent="center" direction="row">
          <Text fontSize="xl" fontWeight="bold">
            {t("markAs", "Mark as:  ")}
          </Text>
        </Flex>
        <Flex py={2} px={2} minWidth="max-content" alignItems="center">
          <Flex alignContent="center" direction="row">
            <FormLabel htmlFor="scrap">{t("scrap2", "Scrap:")}</FormLabel>
            {isLoading && <SkeletonCircle height="20px" width="34px" />}
            {!isLoading && (
              <Switch
                id="scrap"
                isDisabled={
                  boxInTransit ||
                  boxData?.state === "NotDelivered" ||
                  (boxData?.location?.__typename === "ClassicLocation" &&
                    boxData?.location?.defaultBoxState === "Lost") ||
                  !!boxData?.deletedOn
                }
                isReadOnly={isLoading}
                isChecked={boxData?.state === "Scrap"}
                data-testid="box-scrap-btn"
                isFocusable={false}
                onChange={() =>
                  onStateChange(
                    // If the current box state 'Scrap' is toggled, set the defaultBoxState of the box location
                    boxData?.state === "Scrap" &&
                      boxData?.location?.__typename === "ClassicLocation" &&
                      boxData?.location?.defaultBoxState
                      ? boxData?.location?.defaultBoxState
                      : "Scrap",
                  )
                }
                mr={2}
              />
            )}
          </Flex>
          <Spacer />
          <Flex alignContent="center" direction="row">
            <FormLabel htmlFor="lost">{t("lost2", "Lost:")}</FormLabel>
            {isLoading && <SkeletonCircle height="20px" width="34px" mr={2} />}
            {!isLoading && (
              <Switch
                id="lost"
                isFocusable={false}
                data-testid="box-lost-btn"
                isDisabled={
                  boxInTransit ||
                  boxData?.state === "NotDelivered" ||
                  (boxData?.location?.__typename === "ClassicLocation" &&
                    boxData?.location?.defaultBoxState === "Lost") ||
                  !!boxData?.deletedOn
                }
                onChange={() =>
                  onStateChange(
                    // If the current box state 'Lost' is toggled, set the defaultBoxState of the box location
                    boxData?.state === "Lost" &&
                      boxData?.location?.__typename === "ClassicLocation" &&
                      boxData?.location?.defaultBoxState
                      ? boxData?.location?.defaultBoxState
                      : "Lost",
                  )
                }
                mr={2}
                isChecked={boxData?.state === "Lost"}
              />
            )}
          </Flex>
        </Flex>
      </Stack>

      {boxData?.history && boxData?.history?.length > 0 && (
        <>
          <Divider />
          <Stack py={2} px={4} alignContent="center">
            <Flex alignContent="center" direction="column">
              <Text fontSize="lg" fontWeight="bold">
                {t("history", "History:  ")}
              </Text>
              <Spacer />
              <Flex py={0} px={0} alignContent="space-between" verticalAlign="center">
                {!isLoading && <HistoryEntries data={boxData?.history} total={1} />}
                {isLoading && (
                  <SkeletonText noOfLines={3} width="100%" py={2} px={2} alignContent="center" />
                )}
                {boxData?.history && boxData?.history?.length > 1 && (
                  <>
                    <Spacer />
                    <IconButton
                      onClick={onHistoryOpen}
                      border="2px"
                      size="sm"
                      borderRadius="0"
                      isRound
                      aria-label={t("showDetailHistory", "Show detail history")}
                      icon={<Icon as={MdHistory} h={6} w={6} />}
                    />
                  </>
                )}
              </Flex>
            </Flex>
          </Stack>
        </>
      )}
    </Box>
  );
}

export default BoxCard;
