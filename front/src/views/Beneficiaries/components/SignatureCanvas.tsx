import { PointerEvent, useCallback, useEffect, useRef } from "react";
import { Box } from "@chakra-ui/react";
import {
  SIGNATURE_HEIGHT,
  SIGNATURE_WIDTH,
  SignatureLine,
  SignaturePoint,
  parseSignature,
  serializeSignature,
} from "./signature";
import { useTranslation } from "react-i18next";

interface ISignatureCanvasProps {
  /** Signature in the format of jquery.signature.js */
  value: string | null;
  /** Called with the new signature after each stroke, `null` for a blank one */
  onChange?: (value: string | null) => void;
  readOnly?: boolean;
}

const STROKE_COLOR = "#0000ff";
const GUIDE_COLOR = "#a0a0a0";

/**
 * Pad to draw a signature with mouse, touch or pen. The signature is stored in the format of
 * jquery.signature.js so that existing signatures can be displayed.
 */
function SignatureCanvas({ value, onChange, readOnly = false }: ISignatureCanvasProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lines = useRef<SignatureLine[]>([]);
  const currentLine = useRef<SignatureLine | null>(null);

  const redraw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, SIGNATURE_WIDTH, SIGNATURE_HEIGHT);
    if (!readOnly) {
      context.strokeStyle = GUIDE_COLOR;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(10, SIGNATURE_HEIGHT - 30);
      context.lineTo(SIGNATURE_WIDTH - 10, SIGNATURE_HEIGHT - 30);
      context.stroke();
    }
    context.strokeStyle = STROKE_COLOR;
    context.lineWidth = 2;
    context.lineCap = "round";
    context.lineJoin = "round";
    [...lines.current, ...(currentLine.current ? [currentLine.current] : [])].forEach((line) => {
      context.beginPath();
      line.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
      context.stroke();
    });
  }, [readOnly]);

  useEffect(() => {
    lines.current = parseSignature(value);
    redraw();
  }, [value, redraw]);

  const getPoint = (event: PointerEvent<HTMLCanvasElement>): SignaturePoint => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return [Math.round(event.clientX - bounds.left), Math.round(event.clientY - bounds.top)];
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const point = getPoint(event);
    currentLine.current = [point];
    redraw();
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!currentLine.current) return;
    currentLine.current.push(getPoint(event));
    redraw();
  };

  const finishLine = () => {
    if (!currentLine.current) return;
    // A tap is drawn as a dot
    if (currentLine.current.length === 1) currentLine.current.push(currentLine.current[0]);
    lines.current = [...lines.current, currentLine.current];
    currentLine.current = null;
    onChange?.(serializeSignature(lines.current));
  };

  return (
    <Box
      display="inline-block"
      border="2px"
      borderColor={readOnly ? "gray.300" : "black"}
      bg="white"
      lineHeight={0}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={readOnly ? t("signature", "Signature") : t("signaturePad", "Signature pad")}
        data-testid="signature-canvas"
        width={SIGNATURE_WIDTH}
        height={SIGNATURE_HEIGHT}
        style={{
          width: SIGNATURE_WIDTH,
          height: SIGNATURE_HEIGHT,
          touchAction: "none",
          cursor: readOnly ? "default" : "crosshair",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishLine}
        onPointerCancel={finishLine}
      />
    </Box>
  );
}

export default SignatureCanvas;
