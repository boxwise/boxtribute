import { Flex, Box, Spacer, Heading, Wrap, WrapItem, VStack, Center } from "@chakra-ui/react";
import { BoxIcon } from "components/Icon/Transfer/BoxIcon";
import { Shipment } from "queries/types";
import { useTranslation } from "react-i18next";

export interface IShipmentReceivingCardProps {
  shipment: Shipment;
}

function ShipmentReceivingCard({ shipment }: IShipmentReceivingCardProps) {
  const { t } = useTranslation();
  return (
    <Box
      borderTopWidth="2px"
      borderBottomWidth="2px"
      borderTopColor="blackAlpha.500"
      borderBottomColor="blackAlpha.500"
      pt={1}
      pb={1}
    >
      <Flex alignItems="center">
        <Box p={2}>
          <VStack align="start">
            <Heading>
              <Wrap fontSize="xl" fontWeight="extrabold">
                <WrapItem>{shipment?.labelIdentifier}</WrapItem>
              </Wrap>
            </Heading>
            <Heading>
              <Wrap fontSize="md">
                <WrapItem color="gray.500">{t("from4", "From:")}</WrapItem>
                <WrapItem fontWeight="semibold">{shipment?.sourceBase.name}</WrapItem>
                <WrapItem fontWeight="normal">{shipment?.sourceBase.organisation.name}</WrapItem>
              </Wrap>
            </Heading>
          </VStack>
        </Box>
        <Spacer />
        <Box borderColor="black" borderWidth="1px" minWidth="45%" maxH="min-content">
          <Box
            color="white"
            backgroundColor="black"
            mt={0}
            ml={0}
            p={1}
            width="fit-content"
            fontSize="sm"
            fontWeight="semibold"
          >
            {t("received", "RECEIVED")}
          </Box>
          <Box pr={2}>
            <Flex alignItems="flex-end" justifyContent="flex-end">
              <Wrap>
                <WrapItem fontWeight="extrabold" fontSize="lg">
                  {
                    shipment.details.filter((b) => b.receivedOn !== null && b.removedOn === null)
                      .length
                  }{" "}
                  /{" "}
                  {shipment.details.filter((b) => b.removedOn === null).length -
                    shipment.details.filter((b) => b.lostOn !== null).length}
                </WrapItem>
                <WrapItem alignItems="center">
                  <Center>
                    <BoxIcon boxSize={6} />
                  </Center>
                </WrapItem>
              </Wrap>
            </Flex>
          </Box>
        </Box>
      </Flex>
    </Box>
  );
}

export default ShipmentReceivingCard;
