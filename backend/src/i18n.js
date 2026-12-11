/**
 * Traductions des textes générés par le backend (explications, alertes, recommandations, erreurs).
 * Langues : français (par défaut), anglais, arabe.
 */
export const LANGS = ['fr', 'en', 'ar'];
const LOCALES = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-MA' };
const CURRENCY = { fr: 'DH', en: 'DH', ar: 'درهم' };

const M = {
  fr: {
    'err.session': 'Session expirée ou invalide. Veuillez vous reconnecter.',
    'err.invalid': 'Certains champs sont invalides.',
    'err.name.required': 'Le nom est obligatoire.',
    'err.name.length': 'Le nom doit contenir entre 2 et 60 caractères.',
    'err.category': 'Catégorie inconnue.',
    'err.range': '{label} doit être compris entre {min} et {max}.',
    'err.required': '{label} est obligatoire.',
    'field.powerW': 'La puissance (W)',
    'field.hoursPerDay': 'La durée d’utilisation (h/jour)',
    'field.standbyW': 'La puissance de veille (W)',
    'err.reg.name': 'Indiquez votre nom (2 caractères minimum).',
    'err.reg.email': 'Adresse e-mail invalide.',
    'err.reg.password': 'Le mot de passe doit contenir au moins 6 caractères.',
    'err.reg.taken': 'Un compte existe déjà avec cette adresse e-mail.',
    'err.reg.used': 'Adresse déjà utilisée.',
    'err.login': 'E-mail ou mot de passe incorrect.',
    'err.device.limit': 'Limite de 50 appareils atteinte pour le prototype.',
    'err.device.notFound': 'Appareil introuvable.',
    'err.budget.range': 'Le budget doit être compris entre 10 et 100 000 {cur}.',
    'err.alert.range': 'Le seuil d’alerte doit être compris entre 50 et 100 %.',
    'err.route': 'Route API introuvable.',
    'err.json': 'Corps de requête JSON invalide.',
    'err.internal': 'Erreur interne du serveur.',

    'cause.water_heating': ['thermostat réglé trop haut (au-delà de 55-60 °C)', 'résistance entartrée', 'fuite d’eau chaude ou robinet qui goutte'],
    'cause.climate': ['consigne de température trop basse ou trop haute', 'filtres encrassés', 'portes ou fenêtres restées ouvertes'],
    'cause.refrigeration': ['joint de porte usé', 'givre accumulé dans le congélateur', 'porte mal fermée'],
    'cause.cooking': ['utilisation plus fréquente du four', 'préchauffage prolongé'],
    'cause.laundry': ['cycles à haute température plus fréquents', 'séchage en machine'],
    'cause.entertainment': ['durée d’utilisation plus longue', 'appareil laissé allumé sans être regardé'],
    'cause.computing': ['appareil laissé allumé la nuit'],
    'cause.lighting': ['lumières oubliées allumées', 'ampoules halogènes énergivores'],
    'cause.other': ['utilisation plus longue qu’à l’habitude', 'appareil défectueux'],

    'an.dev.title': 'Hausse inhabituelle : {name}',
    'an.dev.explain':
      'Depuis le {since}, « {name} » consomme en moyenne {recent} kWh/jour contre {base} kWh/jour habituellement (+{pct} %). Si cela continue, cela représente environ {extraKwh} kWh et {extraCost} {cur} de plus sur un mois.',
    'an.dev.rule': 'Moyenne des {recent} derniers jours ≥ {pct} % au-dessus de la moyenne des {base} jours précédents.',
    'an.tot.title': 'Consommation globale en hausse',
    'an.tot.explain': 'La consommation du foyer atteint {recentAvg} kWh/jour sur les {recent} derniers jours, contre {base} kWh/jour habituellement (+{pct} %).',
    'an.tot.rule': 'Total des {recent} derniers jours ≥ {pct} % au-dessus de la moyenne des {base} jours précédents.',

    'rec.check.title': 'Vérifier « {name} »',
    'rec.check.water_heating': 'Vérifiez le thermostat (55 °C suffisent), recherchez une fuite d’eau chaude et faites détartrer la résistance si nécessaire.',
    'rec.check.climate': 'Nettoyez les filtres, réglez la consigne à 26 °C en été / 20 °C en hiver et fermez portes et fenêtres.',
    'rec.check.refrigeration': 'Contrôlez le joint de porte et dégivrez le congélateur.',
    'rec.check.default': 'Vérifiez le bon fonctionnement de l’appareil et sa durée d’utilisation récente.',
    'rec.check.reason': 'Hausse de {pct} % détectée depuis le {since}.',
    'rec.wh.title': 'Programmer le chauffe-eau en heures creuses',
    'rec.wh.desc': 'Utilisez un programmateur pour chauffer l’eau la nuit et baissez le thermostat à 55 °C.',
    'rec.wh.reason': 'Le chauffe-eau représente {share} % de votre consommation.',
    'rec.clim.title': 'Ajuster la consigne de la climatisation',
    'rec.clim.desc': 'Chaque degré en moins de chauffage (ou en plus de climatisation) réduit la consommation d’environ 7 %. Visez 20 °C en hiver et 26 °C en été.',
    'rec.clim.reason': '« {name} » consomme {kwh} kWh/jour en moyenne.',
    'rec.wash.title': 'Laver à 30 °C',
    'rec.wash.desc': 'Un lavage à 30 °C au lieu de 60 °C consomme jusqu’à deux fois moins d’énergie. Lancez la machine pleine.',
    'rec.wash.reason': 'Le chauffage de l’eau représente l’essentiel de l’énergie d’un cycle.',
    'rec.led.title': 'Remplacer les ampoules restantes par des LED',
    'rec.led.desc': 'Une LED consomme jusqu’à 80 % de moins qu’une ampoule halogène pour la même lumière.',
    'rec.led.reason': 'Puissance d’éclairage déclarée : {w} W.',
    'rec.standby.title': 'Couper les veilles avec une multiprise à interrupteur',
    'rec.standby.desc': 'Les appareils en veille ({names}) consomment même éteints.',
    'rec.standby.reason': 'Veille estimée : {kwh} kWh par mois.',
    'rec.top.title': 'Réduire l’usage de « {name} »',
    'rec.top.desc': 'Réduire sa durée d’utilisation de 30 minutes par jour aurait un impact visible sur la facture.',
    'rec.top.reason': 'C’est votre appareil le plus énergivore ({share} %).',
    'rec.budget.title': 'Revenir sous votre budget mensuel',
    'rec.budget.desc': 'Pour respecter {budget} {cur}, limitez la dépense à environ {daily} {cur} par jour jusqu’à la fin du mois.',
    'rec.budget.reason': 'Prévision de fin de mois : {forecast} {cur} ({pct} % du budget).',
    'rec.tier.title': 'Rester sous {threshold} kWh ce mois-ci',
    'rec.tier.desc':
      'En réduisant votre consommation d’environ {kwh} kWh d’ici la fin du mois, vous repassez dans la tranche inférieure : tout le mois serait facturé {lowerPrice} {cur}/kWh au lieu de {price} {cur}/kWh.',
    'rec.tier.reason': 'Consommation mensuelle prévue : {projected} kWh, juste au-dessus du seuil de {threshold} kWh.',

    'al.dev.msg': '+{pct} % par rapport à la moyenne habituelle depuis le {since}.',
    'al.exceeded.title': 'Budget mensuel dépassé',
    'al.exceeded.msg': 'Dépense estimée : {spent} {cur} pour un budget de {budget} {cur}.',
    'al.forecast.title': 'Budget bientôt dépassé',
    'al.forecast.msg': 'La prévision de fin de mois ({forecast} {cur}) dépasse votre budget de {budget} {cur}.',
    'al.warning.title': 'Seuil d’alerte budget atteint ({pct} %)',
    'al.warning.msg': 'Vous avez dépensé {spent} % de votre budget mensuel.',
    'al.tier.title': 'Changement de tranche tarifaire',
    'al.tier.msg': 'Votre consommation prévue ({projected} kWh) dépasse {threshold} kWh : le kWh passe de {lowerPrice} à {price} {cur}.',

    'period.12m': '6 derniers mois vs 6 précédents',
    'period.days': 'vs {days} jours précédents',
    'tariff.note': 'Barème simplifié de démonstration, hors redevances et taxes.',
    'tariff.method':
      'Le prix du kWh est déterminé à partir de la consommation moyenne, qui permet d’estimer la consommation mensuelle prévue. En la comparant aux tranches du fournisseur, on détermine la tranche applicable et donc le prix du kWh, appliqué à toute la consommation du mois.',
    'insights.method': 'Règles simples : comparaison de la moyenne des 3 derniers jours à la moyenne des 14 jours précédents.',
    'forecast.method': 'Consommation du mois en cours + consommation moyenne des 7 derniers jours × jours restants.',
    'meta.notice': 'Toutes les mesures sont simulées (données de démonstration). Aucun appareil réel n’est connecté.',
  },

  en: {
    'err.session': 'Session expired or invalid. Please sign in again.',
    'err.invalid': 'Some fields are invalid.',
    'err.name.required': 'Name is required.',
    'err.name.length': 'Name must be between 2 and 60 characters.',
    'err.category': 'Unknown category.',
    'err.range': '{label} must be between {min} and {max}.',
    'err.required': '{label} is required.',
    'field.powerW': 'Power (W)',
    'field.hoursPerDay': 'Usage time (h/day)',
    'field.standbyW': 'Standby power (W)',
    'err.reg.name': 'Enter your name (at least 2 characters).',
    'err.reg.email': 'Invalid email address.',
    'err.reg.password': 'Password must be at least 6 characters.',
    'err.reg.taken': 'An account already exists with this email address.',
    'err.reg.used': 'Address already in use.',
    'err.login': 'Incorrect email or password.',
    'err.device.limit': 'The prototype is limited to 50 devices.',
    'err.device.notFound': 'Device not found.',
    'err.budget.range': 'Budget must be between 10 and 100,000 {cur}.',
    'err.alert.range': 'Alert threshold must be between 50 and 100%.',
    'err.route': 'API route not found.',
    'err.json': 'Invalid JSON request body.',
    'err.internal': 'Internal server error.',

    'cause.water_heating': ['thermostat set too high (above 55-60 °C)', 'scaled heating element', 'hot water leak or dripping tap'],
    'cause.climate': ['temperature setpoint too low or too high', 'dirty filters', 'doors or windows left open'],
    'cause.refrigeration': ['worn door seal', 'ice build-up in the freezer', 'door not closed properly'],
    'cause.cooking': ['more frequent oven use', 'long preheating'],
    'cause.laundry': ['more high-temperature cycles', 'machine drying'],
    'cause.entertainment': ['longer usage time', 'device left on while nobody is watching'],
    'cause.computing': ['device left on overnight'],
    'cause.lighting': ['lights left on', 'energy-hungry halogen bulbs'],
    'cause.other': ['longer use than usual', 'faulty device'],

    'an.dev.title': 'Unusual increase: {name}',
    'an.dev.explain':
      'Since {since}, “{name}” has been using {recent} kWh/day on average versus {base} kWh/day usually (+{pct}%). If this continues, it means about {extraKwh} kWh and {extraCost} {cur} more over a month.',
    'an.dev.rule': 'Average of the last {recent} days ≥ {pct}% above the average of the previous {base} days.',
    'an.tot.title': 'Household consumption is rising',
    'an.tot.explain': 'Household consumption reached {recentAvg} kWh/day over the last {recent} days, versus {base} kWh/day usually (+{pct}%).',
    'an.tot.rule': 'Total of the last {recent} days ≥ {pct}% above the average of the previous {base} days.',

    'rec.check.title': 'Check “{name}”',
    'rec.check.water_heating': 'Check the thermostat (55 °C is enough), look for a hot water leak and have the heating element descaled if needed.',
    'rec.check.climate': 'Clean the filters, set 26 °C in summer / 20 °C in winter and keep doors and windows closed.',
    'rec.check.refrigeration': 'Check the door seal and defrost the freezer.',
    'rec.check.default': 'Check that the device works properly and review its recent usage time.',
    'rec.check.reason': '{pct}% increase detected since {since}.',
    'rec.wh.title': 'Schedule the water heater for off-peak hours',
    'rec.wh.desc': 'Use a timer to heat water at night and lower the thermostat to 55 °C.',
    'rec.wh.reason': 'The water heater accounts for {share}% of your consumption.',
    'rec.clim.title': 'Adjust the air conditioning setpoint',
    'rec.clim.desc': 'Each degree less heating (or more cooling) cuts consumption by about 7%. Aim for 20 °C in winter and 26 °C in summer.',
    'rec.clim.reason': '“{name}” uses {kwh} kWh/day on average.',
    'rec.wash.title': 'Wash at 30 °C',
    'rec.wash.desc': 'A 30 °C wash instead of 60 °C uses up to half the energy. Run full loads.',
    'rec.wash.reason': 'Heating the water is most of a cycle’s energy.',
    'rec.led.title': 'Replace the remaining bulbs with LEDs',
    'rec.led.desc': 'An LED uses up to 80% less energy than a halogen bulb for the same light.',
    'rec.led.reason': 'Declared lighting power: {w} W.',
    'rec.standby.title': 'Cut standby power with a switched power strip',
    'rec.standby.desc': 'Devices on standby ({names}) keep consuming even when off.',
    'rec.standby.reason': 'Estimated standby: {kwh} kWh per month.',
    'rec.top.title': 'Use “{name}” less',
    'rec.top.desc': 'Cutting its usage by 30 minutes a day would make a visible difference on the bill.',
    'rec.top.reason': 'It is your most energy-hungry device ({share}%).',
    'rec.budget.title': 'Get back under your monthly budget',
    'rec.budget.desc': 'To stay within {budget} {cur}, limit spending to about {daily} {cur} per day until the end of the month.',
    'rec.budget.reason': 'End-of-month forecast: {forecast} {cur} ({pct}% of the budget).',
    'rec.tier.title': 'Stay under {threshold} kWh this month',
    'rec.tier.desc':
      'By cutting about {kwh} kWh before the end of the month, you drop back into the lower tier: the whole month would be billed at {lowerPrice} {cur}/kWh instead of {price} {cur}/kWh.',
    'rec.tier.reason': 'Projected monthly consumption: {projected} kWh, just above the {threshold} kWh threshold.',

    'al.dev.msg': '+{pct}% compared with the usual average since {since}.',
    'al.exceeded.title': 'Monthly budget exceeded',
    'al.exceeded.msg': 'Estimated spending: {spent} {cur} for a budget of {budget} {cur}.',
    'al.forecast.title': 'Budget about to be exceeded',
    'al.forecast.msg': 'The end-of-month forecast ({forecast} {cur}) exceeds your budget of {budget} {cur}.',
    'al.warning.title': 'Budget alert threshold reached ({pct}%)',
    'al.warning.msg': 'You have spent {spent}% of your monthly budget.',
    'al.tier.title': 'Tariff tier change',
    'al.tier.msg': 'Your projected consumption ({projected} kWh) exceeds {threshold} kWh: the kWh price rises from {lowerPrice} to {price} {cur}.',

    'period.12m': 'last 6 months vs previous 6',
    'period.days': 'vs previous {days} days',
    'tariff.note': 'Simplified demo tariff, excluding fees and taxes.',
    'tariff.method':
      'The kWh price is set from the average consumption, which gives the projected monthly consumption. Comparing it with the supplier’s tiers gives the applicable tier, and therefore the kWh price, applied to the whole month’s consumption.',
    'insights.method': 'Simple rules: the average of the last 3 days is compared with the average of the previous 14 days.',
    'forecast.method': 'Consumption so far this month + average consumption of the last 7 days × remaining days.',
    'meta.notice': 'All measurements are simulated (demo data). No real device is connected.',
  },

  ar: {
    'err.session': 'انتهت الجلسة أو أنها غير صالحة. يرجى تسجيل الدخول من جديد.',
    'err.invalid': 'بعض الحقول غير صالحة.',
    'err.name.required': 'الاسم إلزامي.',
    'err.name.length': 'يجب أن يتكون الاسم من 2 إلى 60 حرفًا.',
    'err.category': 'فئة غير معروفة.',
    'err.range': 'يجب أن تكون قيمة {label} بين {min} و{max}.',
    'err.required': '{label} إلزامية.',
    'field.powerW': 'القدرة (واط)',
    'field.hoursPerDay': 'مدة الاستعمال (ساعة/يوم)',
    'field.standbyW': 'قدرة وضع الاستعداد (واط)',
    'err.reg.name': 'أدخل اسمك (حرفان على الأقل).',
    'err.reg.email': 'عنوان البريد الإلكتروني غير صالح.',
    'err.reg.password': 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
    'err.reg.taken': 'يوجد حساب مسجل بهذا البريد الإلكتروني.',
    'err.reg.used': 'العنوان مستعمل من قبل.',
    'err.login': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    'err.device.limit': 'النموذج الأولي محدود في 50 جهازًا.',
    'err.device.notFound': 'الجهاز غير موجود.',
    'err.budget.range': 'يجب أن تكون الميزانية بين 10 و100000 {cur}.',
    'err.alert.range': 'يجب أن تكون عتبة التنبيه بين 50 و100٪.',
    'err.route': 'مسار API غير موجود.',
    'err.json': 'محتوى طلب JSON غير صالح.',
    'err.internal': 'خطأ داخلي في الخادم.',

    'cause.water_heating': ['منظم الحرارة مضبوط على درجة عالية جدًا (أكثر من 55-60 °C)', 'ترسب الكلس على المقاومة', 'تسرب الماء الساخن أو صنبور يقطر'],
    'cause.climate': ['درجة حرارة مضبوطة منخفضة أو مرتفعة جدًا', 'مرشحات متسخة', 'أبواب أو نوافذ مفتوحة'],
    'cause.refrigeration': ['تآكل مطاط الباب', 'تراكم الجليد في المجمد', 'باب غير محكم الإغلاق'],
    'cause.cooking': ['استعمال الفرن بشكل أكثر', 'تسخين مسبق طويل'],
    'cause.laundry': ['دورات غسيل أكثر بحرارة عالية', 'التجفيف في الآلة'],
    'cause.entertainment': ['مدة استعمال أطول', 'جهاز يبقى مشتغلًا دون مشاهدة'],
    'cause.computing': ['جهاز يبقى مشتغلًا طوال الليل'],
    'cause.lighting': ['أضواء منسية مشتعلة', 'مصابيح هالوجين كثيرة الاستهلاك'],
    'cause.other': ['استعمال أطول من المعتاد', 'جهاز معطل'],

    'an.dev.title': 'ارتفاع غير معتاد: {name}',
    'an.dev.explain':
      'منذ {since}، يستهلك «{name}» في المتوسط {recent} كيلوواط ساعة/يوم مقابل {base} كيلوواط ساعة/يوم عادةً (+{pct}٪). إذا استمر هذا الوضع، فهذا يعني حوالي {extraKwh} كيلوواط ساعة و{extraCost} {cur} إضافية خلال شهر.',
    'an.dev.rule': 'متوسط آخر {recent} أيام أعلى بنسبة {pct}٪ أو أكثر من متوسط الـ{base} يومًا السابقة.',
    'an.tot.title': 'ارتفاع الاستهلاك الإجمالي',
    'an.tot.explain': 'بلغ استهلاك المنزل {recentAvg} كيلوواط ساعة/يوم خلال آخر {recent} أيام، مقابل {base} كيلوواط ساعة/يوم عادةً (+{pct}٪).',
    'an.tot.rule': 'مجموع آخر {recent} أيام أعلى بنسبة {pct}٪ أو أكثر من متوسط الـ{base} يومًا السابقة.',

    'rec.check.title': 'تفقد «{name}»',
    'rec.check.water_heating': 'تحقق من منظم الحرارة (55 °C كافية)، وابحث عن تسرب للماء الساخن، وأزل الكلس عن المقاومة إذا لزم الأمر.',
    'rec.check.climate': 'نظف المرشحات، واضبط الحرارة على 26 °C صيفًا و20 °C شتاءً، وأغلق الأبواب والنوافذ.',
    'rec.check.refrigeration': 'تحقق من مطاط الباب وأزل الجليد من المجمد.',
    'rec.check.default': 'تحقق من حسن اشتغال الجهاز ومن مدة استعماله مؤخرًا.',
    'rec.check.reason': 'تم رصد ارتفاع بنسبة {pct}٪ منذ {since}.',
    'rec.wh.title': 'برمجة سخان الماء في ساعات خارج الذروة',
    'rec.wh.desc': 'استعمل مؤقتًا لتسخين الماء ليلًا، وخفض منظم الحرارة إلى 55 °C.',
    'rec.wh.reason': 'يمثل سخان الماء {share}٪ من استهلاكك.',
    'rec.clim.title': 'ضبط درجة حرارة المكيف',
    'rec.clim.desc': 'كل درجة أقل في التدفئة (أو أكثر في التبريد) تقلل الاستهلاك بحوالي 7٪. اضبط 20 °C شتاءً و26 °C صيفًا.',
    'rec.clim.reason': 'يستهلك «{name}» في المتوسط {kwh} كيلوواط ساعة/يوم.',
    'rec.wash.title': 'الغسيل على 30 °C',
    'rec.wash.desc': 'الغسيل على 30 °C بدل 60 °C يستهلك طاقة أقل بالنصف تقريبًا. شغل الآلة وهي ممتلئة.',
    'rec.wash.reason': 'تسخين الماء يمثل معظم طاقة دورة الغسيل.',
    'rec.led.title': 'استبدال المصابيح المتبقية بمصابيح LED',
    'rec.led.desc': 'يستهلك مصباح LED طاقة أقل بنسبة تصل إلى 80٪ مقارنة بمصباح هالوجين لنفس الإضاءة.',
    'rec.led.reason': 'قدرة الإنارة المصرح بها: {w} واط.',
    'rec.standby.title': 'إيقاف وضع الاستعداد بمشترك كهربائي بزر',
    'rec.standby.desc': 'الأجهزة في وضع الاستعداد ({names}) تستهلك الكهرباء حتى وهي مطفأة.',
    'rec.standby.reason': 'الاستهلاك المقدر في وضع الاستعداد: {kwh} كيلوواط ساعة شهريًا.',
    'rec.top.title': 'تقليل استعمال «{name}»',
    'rec.top.desc': 'تقليل مدة استعماله بـ30 دقيقة يوميًا سيكون له أثر واضح على الفاتورة.',
    'rec.top.reason': 'إنه أكثر أجهزتك استهلاكًا للطاقة ({share}٪).',
    'rec.budget.title': 'العودة إلى ما دون ميزانيتك الشهرية',
    'rec.budget.desc': 'لاحترام ميزانية {budget} {cur}، حدد إنفاقك في حوالي {daily} {cur} يوميًا حتى نهاية الشهر.',
    'rec.budget.reason': 'توقع نهاية الشهر: {forecast} {cur} ({pct}٪ من الميزانية).',
    'rec.tier.title': 'البقاء تحت {threshold} كيلوواط ساعة هذا الشهر',
    'rec.tier.desc':
      'بتقليل استهلاكك بحوالي {kwh} كيلوواط ساعة قبل نهاية الشهر، تعود إلى الشطر الأدنى: سيُحتسب الشهر كله بسعر {lowerPrice} {cur} للكيلوواط ساعة بدل {price} {cur}.',
    'rec.tier.reason': 'الاستهلاك الشهري المتوقع: {projected} كيلوواط ساعة، أعلى بقليل من عتبة {threshold} كيلوواط ساعة.',

    'al.dev.msg': '+{pct}٪ مقارنة بالمتوسط المعتاد منذ {since}.',
    'al.exceeded.title': 'تم تجاوز الميزانية الشهرية',
    'al.exceeded.msg': 'الإنفاق المقدر: {spent} {cur} مقابل ميزانية قدرها {budget} {cur}.',
    'al.forecast.title': 'الميزانية على وشك التجاوز',
    'al.forecast.msg': 'توقع نهاية الشهر ({forecast} {cur}) يتجاوز ميزانيتك البالغة {budget} {cur}.',
    'al.warning.title': 'تم بلوغ عتبة تنبيه الميزانية ({pct}٪)',
    'al.warning.msg': 'لقد أنفقت {spent}٪ من ميزانيتك الشهرية.',
    'al.tier.title': 'تغيير الشطر التعريفي',
    'al.tier.msg': 'استهلاكك المتوقع ({projected} كيلوواط ساعة) يتجاوز {threshold} كيلوواط ساعة: يرتفع سعر الكيلوواط ساعة من {lowerPrice} إلى {price} {cur}.',

    'period.12m': 'آخر 6 أشهر مقابل الـ6 السابقة',
    'period.days': 'مقابل الـ{days} يومًا السابقة',
    'tariff.note': 'تعريفة مبسطة للعرض التوضيحي، دون احتساب الرسوم والضرائب.',
    'tariff.method':
      'يُحدَّد سعر الكيلوواط ساعة انطلاقًا من متوسط الاستهلاك، الذي يسمح بتقدير الاستهلاك الشهري المتوقع. وبمقارنته بأشطر المزوّد، نحدد الشطر المطبق وبالتالي سعر الكيلوواط ساعة، الذي يُطبق على كامل استهلاك الشهر.',
    'insights.method': 'قواعد بسيطة: مقارنة متوسط آخر 3 أيام بمتوسط الـ14 يومًا السابقة.',
    'forecast.method': 'استهلاك الشهر الجاري + متوسط استهلاك آخر 7 أيام × الأيام المتبقية.',
    'meta.notice': 'جميع القياسات محاكاة (بيانات توضيحية). لا يوجد أي جهاز حقيقي متصل.',
  },
};

/** Noms traduits des appareils de démonstration (clé = nom français d'origine). */
const SEED_NAMES = {
  en: {
    'Réfrigérateur-congélateur': 'Fridge-freezer',
    'Chauffe-eau électrique 80 L': 'Electric water heater 80 L',
    'Climatiseur réversible': 'Reversible air conditioner',
    'Machine à laver': 'Washing machine',
    'Four électrique': 'Electric oven',
    'Micro-ondes': 'Microwave',
    'Télévision': 'Television',
    'Console de jeux': 'Game console',
    'Box internet': 'Internet router',
    'Ordinateur portable': 'Laptop',
    'Éclairage (halogène + LED)': 'Lighting (halogen + LED)',
    'Fer à repasser': 'Iron',
  },
  ar: {
    'Réfrigérateur-congélateur': 'ثلاجة بمجمد',
    'Chauffe-eau électrique 80 L': 'سخان ماء كهربائي 80 لتر',
    'Climatiseur réversible': 'مكيف هواء عكسي',
    'Machine à laver': 'آلة الغسيل',
    'Four électrique': 'فرن كهربائي',
    'Micro-ondes': 'ميكروويف',
    'Télévision': 'تلفاز',
    'Console de jeux': 'جهاز ألعاب',
    'Box internet': 'موجه الإنترنت',
    'Ordinateur portable': 'حاسوب محمول',
    'Éclairage (halogène + LED)': 'الإنارة (هالوجين + LED)',
    'Fer à repasser': 'مكواة',
  },
};

const SEED_ROOMS = {
  en: { Cuisine: 'Kitchen', 'Salle de bain': 'Bathroom', Salon: 'Living room', Buanderie: 'Laundry room', Bureau: 'Office', 'Toute la maison': 'Whole house' },
  ar: { Cuisine: 'المطبخ', 'Salle de bain': 'الحمام', Salon: 'الصالون', Buanderie: 'غرفة الغسيل', Bureau: 'المكتب', 'Toute la maison': 'المنزل كله' },
};

/** Langue de la requête : en-tête X-Lang, sinon Accept-Language, sinon français. */
export function resolveLang(req) {
  const pick = (v) => String(v || '').toLowerCase().slice(0, 2);
  const x = pick(req.get('x-lang'));
  if (LANGS.includes(x)) return x;
  const accept = String(req.get('accept-language') || '')
    .split(',')
    .map(pick)
    .find((l) => LANGS.includes(l));
  return accept || 'fr';
}

export function makeI18n(lang = 'fr') {
  const L = LANGS.includes(lang) ? lang : 'fr';
  const locale = LOCALES[L];
  const t = (key, params = {}) => {
    const msg = M[L][key] ?? M.fr[key] ?? key;
    if (Array.isArray(msg)) return msg;
    return msg.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? `{${k}}`));
  };
  const num = (v, digits = 1) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(v);
  const day = (key) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(new Date(y, m - 1, d));
  };
  /** Nom d'appareil affiché : les appareils de démo non renommés sont traduits. */
  const deviceName = (dev) => (dev.seedKey && dev.name === dev.seedKey ? SEED_NAMES[L]?.[dev.name] || dev.name : dev.name);
  const room = (r) => SEED_ROOMS[L]?.[r] || r;
  return { lang: L, locale, cur: CURRENCY[L], t, num, day, deviceName, room };
}
