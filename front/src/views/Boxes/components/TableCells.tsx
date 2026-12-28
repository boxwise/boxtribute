import { CellContext } from "@tanstack/react-table";
import { CellProps } from "react-table";
import { Tag, TagLabel, Wrap, WrapItem, chakra } from "@chakra-ui/react";
import { RiQrCodeLine } from "react-icons/ri";

import { colorIsBright } from "utils/helpers";

export function StateCell({ getValue }: CellContext<any, any>) {
  let color = "inherit";
  const name = getValue();

  if (
    name === "MarkedForShipment" ||
    name === "InTransit" ||
    name === "Receiving" ||
    name === "Donated"
  ) {
    color = "blue.700";
  } else if (name === "InStock") {
    color = "green.700";
  } else if (name === "Scrap" || name === "Lost" || name === "NotDelivered") {
    color = "red.700";
  }

  return (
    <chakra.span as="b" color={color}>
      {name}
    </chakra.span>
  );
}

function TagList({ tags }: { tags: { id: string; name: string; color: string }[] }) {
  return (
    <Wrap spacing={1}>
      {tags.map((tag) => (
        <WrapItem key={tag.id}>
          <Tag bg={tag.color} color={colorIsBright(tag.color) ? "black" : "white"}>
            <TagLabel>{tag.name}</TagLabel>
          </Tag>
        </WrapItem>
      ))}
    </Wrap>
  );
}

/** For tables that still use react-table v7 */
export function TagsCell({ value }: CellProps<any>) {
  return <TagList tags={value} />;
}

export function TagsCellV8({ getValue }: CellContext<any, any>) {
  return <TagList tags={getValue()} />;
}

export function DaysCell({ getValue }: CellContext<any, any>) {
  const value = getValue();
  if (value === 1) {
    return <chakra.span>1 day</chakra.span>;
  }
  return <chakra.span>{value} days</chakra.span>;
}

export function QrCodeCell({ getValue }: CellContext<any, any>) {
  if (getValue()) {
    return <RiQrCodeLine color="black" size="1.5em" />;
  }
  return <chakra.div />;
}
