import { Language } from "./beneficiaryFormUtils";
import i18next from "@boxtribute/shared-components/utils/i18n";

// Templates for Francais, العربية (Arabic), فارسی (Farsi), Somali and Italian will be added
export const PRIVACY_DECLARATION_TEMPLATES: Partial<Record<Language, string>> = {
  get en() {
    return i18next.t(
      "informationAboutPrivacyPolicies",
      "## Information about privacy policies\n\n{ORGANIZATION_NAME} wish to reassert you that we are protecting your private information, with reference to the new privacy policies that applies to EU/EES countries.\n\nFor refugees that receive aid/assistance/ from {ORGANIZATION_NAME} (clothes/shoes/food/other assistance or activities), the following information is retained:\n- Name\n- Age (date of birth)\n- Nationality (in some cases)\n- Address (e.g. container number in the refugee camp)\n- Telephone number (in some cases)\n- Email address (in some cases)\n- Gender\n\nYou do on your own provide us with your personal information in conversation with representatives from {ORGANIZATION_NAME}. We need this information to ensure that you are part of our distribution and/or other services provided by the organisation, and to make sure that we have enough equipment for our beneficiaries.\n\n{ORGANIZATION_NAME} does not share your personal information with other parties.\n\nTo access the mentioned services provided by {ORGANIZATION_NAME}, you must agree that we can continue to process and retain this information about you.\n\nI, **{BENEFICIARY_FULL_NAME}**, agree that my personal information is stored and processed as described in the Privacy Policy of {ORGANIZATION_NAME}.\n\nI also agree that my family's personal information is stored and processed as described above.",
    );
  },
  get it() {
    return i18next.t(
      "informazioniSullaPrivacyPolicy",
      "## Informazioni sulla privacy policy\n\n{ORGANIZATION_NAME} desidera informarti che stiamo proteggendo le tue informazioni private, con riferimento alle nuove politiche sulla privacy che si applicano ai paesi dell'UE / SEE.\n\nPer i beneficiari che usufruiscono dei servizi di {ORGANIZATION_NAME} (fornitura vestiti / scarpe / altro), vengono conservate le seguenti informazioni:\n\n- Nome\n- Età (data di nascita)\n- Nazionalità (se comunicata)\n- Numero di telefono (se comunicato)\n- Indirizzo email (se comunicato)\n- Genere\n\nQueste informazioni vengono fornite durante un colloquio con i rappresentanti di {ORGANIZATION_NAME}. Abbiamo bisogno di queste informazioni per assicurarci che tu possa usufruire dei servizi forniti dall'organizzazione e per assicurarci di avere attrezzature sufficienti per i nostri beneficiari.\n\n{ORGANIZATION_NAME} non condivide le tue informazioni personali con altre parti.\n\nPer accedere ai servizi menzionati forniti da {ORGANIZATION_NAME}, devi accettare che possiamo elaborare e conservare queste informazioni su di te.\n\nIo sottoscritto, **{BENEFICIARY_FULL_NAME}**, accetto che le mie informazioni personali siano archiviate ed elaborate come descritto nella Privacy Policy di {ORGANIZATION_NAME}.\n\nAccetto inoltre che le informazioni personali della mia famiglia (ove fornite) siano archiviate ed elaborate come descritto sopra.",
    );
  },
  get fr() {
    return i18next.t(
      "informationsSurLesNouvellesReglesDe",
      "## Informations sur les nouvelles règles de confidentialité\n{ORGANIZATION_NAME} souhaite vous réaffirmer que nous protégeons vos données privées, conformément nouvelles règles de confidentialité applicables aux pays de UE/EEA.\n\nPour les réfugiés qui reçoivent aide/assistance de {ORGANIZATION_NAME} (vêtements/ chaussures/nourriture/autre assistance ou activités), les données suivantes sont gardées:\n- Nom\n- Âge\n- Nationalité\n- Adresse (par exemple: numéro de conteneur dans le camp de réfugiés)\n- Numéro de téléphone (dans certains cas)\n- Le genre (dans certain cas)\n\nSi vous choisissez de communiquer des données personnelles, vous acceptez l’utilisation de ces données par des représentants de {ORGANIZATION_NAME}. Nous avons besoin de ces données pour assurer que vous faites partie de notre distribution et/ou des autres services fournis, et pour assurer que nous avons suffisamment d'équipement pour nos bénéficiaires.\n\n{ORGANIZATION_NAME} ne partage pas des données personnelle avec des tierces parties.\n\nPour accéder aux services mentionnés fournis par {ORGANIZATION_NAME} vous devez accepter que nous pouvons continuer à traiter et garder ces données à votre sujet.\n\nJe suis d’accord pour que mes données personnelles soient gardées et traitées comme décrit dans les règles de confidentialité de {ORGANIZATION_NAME}.\n\nJ’approuve également que les données personnelles de ma famille soient stockées et traitées ainsi que décrit ci-dessus.",
    );
  },
  ar: `## معلومات حول سياسات الخصوصية الجديدة

ترغب منظمة
{ORGANIZATION_NAME}
في إعادة تأكيد أننا نحمي معلوماتك الخاصة ، مع الإشارة إلى سياسات الخصوصية الجديدة التي تنطبق على دول الاتحاد الأوروبي / المنطقة الاقتصادية الأوروبية.

للاجئين الذين يتلقون مساعدات / مساعدة / من منظمة
{ORGANIZATION_NAME}
(ملابس / أحذية / طعام / مساعدات أو أنشطة أخرى) ، يتم الاحتفاظ بالمعلومات التالية
:

- اسم
- العمر ، (تاريخ الميلاد)
- الجنسية (في بعض الحالات)
- العنوان (مثل رقم الكرفانة في مخيم اللاجئين)
- رقم الهاتف (في بعض الحالات)
- جنس

أنت وحدك تزودنا بمعلوماتك الشخصية في محادثة مع ممثلين من منظمة
{ORGANIZATION_NAME}.

نحتاج إلى هذه المعلومات للتأكد من أنك جزء من خدمات التوزيع و / أو الخدمات الأخرى التي تقدمها المؤسسة ، وللتأكد من أن لدينا ما يكفي من المعدات للمستفيدين.

لا يقوم منظمة
{ORGANIZATION_NAME}
  بمشاركة معلوماتك الشخصية مع أطراف أخرى

للوصول إلى الخدمات المذكورة التي تقدمها ، يجب أن توافق على أنه يمكننا مواصلة معالجة هذه المعلومات الخاصة بك والاحتفاظ بها

أوافق على أن معلوماتي الشخصية يتم تخزينها ومعالجتها كما هو موضح في سياسة الخصوصية الخاصة {ORGANIZATION_NAME}.

أوافق أيضًا على أن المعلومات الشخصية لعائلتي يتم تخزينها ومعالجتها كما هو موضح أعلاه.
`,
  fa: `## اطلاعات جدید راجع به خط مش (سیاست)های حفظ حریم شخصی

سازمان
{ORGANIZATION_NAME}
امیدوار است که به شما اطمینان دهد، با در نظر گرفتن سیاست های جدید حفظ حریم شخصی که در کشور های اتحادیه اروپا و EES تطبیق میشود از اطلاعات شخصی شما محافظت نماییم .

برای مهاجرانی که کمک از سازمان
{ORGANIZATION_NAME}
دریافت میکنند،مثل(لباس،کفش،غذا یا کمک های دیگر و  فعالیت های دیگر ، اطلاعات ذیل ثبت میگردد
:

- اسم
- سن(تاریخ تولد)
- ملیت(در صورت نیاز)
- آدرس (شماره کانکس در کمپ مهاجران)
- شماره تلفن(در صورت نیاز)
- جنسیت

شما خودتان این اطلاعات شخصی را  طی گفتگو با نماینده ما در سازمان
{ORGANIZATION_NAME}
در میان بگذارید. ما به این اطلاعات جهت اطمینان بخاطر آمار توزیع و سایر خدماتی که از طرف سازمان فراهم میگردد لازم داریم، و این ما را مطمئن میسازد که چقدر تجهیزات برای بهره برداران داریم.
سازمان
{ORGANIZATION_NAME}
اطلاعات شخصی شما را در اختیار ارگان های دیگر  نمی گذارد.

برای دسترسی به خدمات ذکر شده که توسط سازمان
{ORGANIZATION_NAME}
فراهم میگردد، شما باید موافقت نمایید که اطلاعات شخصی شما برای ادامه ی پروسه ثبت میگردد. 

من موافق هستم که اطلاعات شخصی ام طوری که ذکر شد برای پروسه حفظ حریم خصوصی در سازمان
{ORGANIZATION_NAME}
ثبت گردد.

من همچنان موافقم که اطلاعات شخصی خانواده ام طبق پروسه شرح داده شده فوق ثبت گردد.
`,
  get so() {
    return i18next.t(
      "warbixinKuSaabsanQaanunkaXogQarinteena",
      "## Warbixin ku saabsan Qaanunka xog qarinteena cusub.\n\n{ORGANIZATION_NAME} Waxay jeclaan laheyd inaan ku damaanaad qaadno inaan ilaalino maclaamaadkaaga shaqsiga ah anagoo ku dhaqmeyna xeerarka cusub ee dhowrista xogta shaqsiyaad ee wadamada Miwodaga Yurub (EU) iyo Wadamada Dhaqaale Wadaaga Yurub (EES).\n\nKa faa’ideysteyaasha gargaaka ka helaya Xarunta Qeybinta Ee {ORGANIZATION_NAME}. Waxaa looga baahan yahay waxyaabahan soo socda:\n\n- Magaca\n- Da’da (taariikh dhalashada)\n- Wadanka dhalashada (Mararka qaar)\n- Adreyska aad degan tahay: (Kaamka magaciisa)\n- Telefoon number (mararka qaar)\n- Lab/ Dhedig\n\nAdiga ayaa lagaa rabaa inaad macluumaadkaaga shaqsiga ah u soo sheegto wakiilada {ORGANIZATION_NAME}. Waxan ugu baahanahay macluumaadkaan si aan u xaqiijino inaad qeyb ka tahay barnaamijkeena wax qeybinta ee ah hey’adu sameyso, sidoo kale waxay muhuum u yihiin si loo qorsheeyo balamaha si aan u xaqiijino inaan u heyno ka faa’ideysteyaasheena alaab ku filan.\n\n{ORGANIZATION_NAME} lama wadaageyso macluumaadkaaga shaqsiga ah qeybaha kale.\n\nSi ay xarumaha qeybinta {ORGANIZATION_NAME} ugu shaqeyaan si sax ah, fadlan aqbal inaan qorno oo aana keydino macluumaadkaaga shaqsiga ah.\n\nAnigoo ah, **{BENEFICIARY_FULL_NAME}**, Waxaan aqbalayaa in macluumaadkeyga shaqsiga ah lagu qoro laguna keydiyo sida ay qabaan Qawaaniinta Xog Dhowristaf {ORGANIZATION_NAME}.\n\nSidoo kale waxaan aqbalayaa in macluumaadka shaqsiga ah ee qoyskeyga lagu qoro looguna keediyo sida kor ku xusan.",
    );
  },
};

export const PRIVACY_DECLARATION_LANGUAGE_NAMES: Partial<Record<Language, string>> = {
  en: "English",
  it: "Italian",
  fr: "Français",
  ar: "العربية",
  fa: "فارسی",
  so: "Somali",
};

export const RIGHT_TO_LEFT_LANGUAGES: Language[] = ["ar", "ckb", "fa", "ps", "prs", "ur"];

const escapeMarkdown = (text: string) => text.replace(/([\\`*_{}[\]()#+!|<>~-])/g, "\\$1");

/** Shown instead of the name of the beneficiary as long as it is unknown */
const MISSING_NAME = "\\*\\*\\*";

export const fillPrivacyDeclaration = (
  template: string,
  organisationName: string,
  beneficiaryFirstName: string,
  beneficiaryLastName: string,
) => {
  const fullName = `${beneficiaryFirstName.trim()} ${beneficiaryLastName.trim()}`.trim();
  return template
    .replaceAll("{ORGANIZATION_NAME}", () => escapeMarkdown(organisationName))
    .replaceAll("{BENEFICIARY_FULL_NAME}", () =>
      fullName ? escapeMarkdown(fullName) : MISSING_NAME,
    );
};
