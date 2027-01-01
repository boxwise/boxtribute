import { useState } from "react";
import { Box, Button, FormControl, FormLabel, Select, Text } from "@chakra-ui/react";
import ReactMarkdownBase from "react-markdown";
import { Language } from "./beneficiaryFormUtils";
import SignatureCanvas from "./SignatureCanvas";
import {
  PRIVACY_DECLARATION_LANGUAGE_NAMES,
  PRIVACY_DECLARATION_TEMPLATES,
  RIGHT_TO_LEFT_LANGUAGES,
  fillPrivacyDeclaration,
} from "./privacyDeclaration";
import { formatDisplayDate } from "./transformers";
import { useTranslation } from "react-i18next";

// Type cast needed due to peer @types/react version mismatch with react-markdown
const ReactMarkdown = ReactMarkdownBase as unknown as React.FC<{ children: string }>;

interface IPrivacyDeclarationTabProps {
  organisationName: string;
  /** Live values of the profile form */
  firstName: string;
  lastName: string;
  /** Stored signature of a signed beneficiary. The signature can't be changed anymore. */
  signedSignature?: string | null;
  isSigned: boolean;
  dateOfSignature?: string | null;
  /** The signature that is drawn for an unsigned beneficiary */
  signature: string | null;
  onSignatureChange: (signature: string | null) => void;
}

function PrivacyDeclarationTab({
  organisationName,
  firstName,
  lastName,
  signedSignature,
  isSigned,
  dateOfSignature,
  signature,
  onSignatureChange,
}: IPrivacyDeclarationTabProps) {
  const { t } = useTranslation();
  const [language, setLanguage] = useState<Language>("en");
  const template = PRIVACY_DECLARATION_TEMPLATES[language] ?? "";

  return (
    <Box>
      <FormControl maxW="xs" mb={4}>
        <FormLabel>{t("language", "Language")}</FormLabel>
        <Select
          border="2px"
          borderColor="black"
          borderRadius={0}
          value={language}
          onChange={(event) => setLanguage(event.target.value as Language)}
        >
          {Object.entries(PRIVACY_DECLARATION_LANGUAGE_NAMES).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </Select>
      </FormControl>
      <Box
        data-testid="privacy-declaration"
        dir={RIGHT_TO_LEFT_LANGUAGES.includes(language) ? "rtl" : "ltr"}
        mb={6}
        sx={{
          h2: { fontSize: "xl", fontWeight: "bold", mb: 2 },
          p: { mb: 3 },
          ul: { pl: 6, mb: 3 },
        }}
      >
        <ReactMarkdown>
          {fillPrivacyDeclaration(template, organisationName, firstName, lastName)}
        </ReactMarkdown>
      </Box>
      {isSigned && dateOfSignature && (
        <Text mb={2}>
          {t("signedOnDateOfSignature", "Signed on: {{dateOfSignature}}", {
            dateOfSignature: formatDisplayDate(dateOfSignature),
          })}
        </Text>
      )}
      {isSigned ? (
        <SignatureCanvas value={signedSignature ?? null} readOnly />
      ) : (
        <>
          <SignatureCanvas value={signature} onChange={onSignatureChange} />
          <Box mt={2}>
            <Button
              variant="outline"
              size="sm"
              borderRadius={0}
              onClick={() => onSignatureChange(null)}
            >
              {t("clear", "Clear")}
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}

export default PrivacyDeclarationTab;
