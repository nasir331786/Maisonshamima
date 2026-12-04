import React, { createContext, useContext, useEffect, useState } from 'react';
import type { LocalizedText } from '../data/catalog';

export type Lang = 'en' | 'ar';

const DICTIONARY = {
  announce: {
    en: 'An Expression of Timeless Elegance · Complimentary Worldwide Shipping',
    ar: 'تعبيرٌ عن الأناقة الخالدة · شحن دولي مجاني',
  },
  navHome: { en: 'Home', ar: 'الرئيسية' },
  navCollections: { en: 'Collections', ar: 'المجموعات' },
  navShop: { en: 'Abaya Collection', ar: 'تشكيلة العبايات' },
  navStory: { en: 'Our Story', ar: 'قصتنا' },
  navCraft: { en: 'Craftsmanship', ar: 'الحِرفة' },
  navBespoke: { en: 'Bespoke', ar: 'التفصيل الخاص' },
  navContact: { en: 'Contact', ar: 'تواصل معنا' },
  bag: { en: 'Bag', ar: 'الحقيبة' },
  menu: { en: 'Menu', ar: 'القائمة' },
  close: { en: 'Close', ar: 'إغلاق' },
  langSwitch: { en: 'العربية', ar: 'English' },
  search: { en: 'Search', ar: 'بحث' },
  searchPrompt: {
    en: 'Search creations, colours, fabrics or collections',
    ar: 'ابحثي عن الإبداعات والألوان والأقمشة والمجموعات',
  },
  searchSuggestions: { en: 'Suggested Discoveries', ar: 'اكتشافات مقترحة' },
  noResults: { en: 'No creations match your selection.', ar: 'لا توجد إبداعات تطابق اختياركِ.' },
  clearFilters: { en: 'Clear filters', ar: 'مسح الفلاتر' },
  wishlist: { en: 'Saved Creations', ar: 'الإبداعات المحفوظة' },
  saveCreation: { en: 'Save creation', ar: 'حفظ الإبداع' },
  unsaveCreation: { en: 'Remove saved creation', ar: 'إزالة الإبداع المحفوظ' },
  savedEmpty: { en: 'Your saved edit begins here.', ar: 'تبدأ مجموعتكِ المحفوظة هنا.' },
  account: { en: 'My Account', ar: 'حسابي' },
  signIn: { en: 'Sign in', ar: 'تسجيل الدخول' },
  createAccount: { en: 'Create account', ar: 'إنشاء حساب' },
  password: { en: 'Password', ar: 'كلمة المرور' },
  forgotPassword: { en: 'Forgot password?', ar: 'نسيتِ كلمة المرور؟' },
  resetPassword: { en: 'Reset password', ar: 'إعادة تعيين كلمة المرور' },
  newPassword: { en: 'New password', ar: 'كلمة المرور الجديدة' },
  signOut: { en: 'Sign out', ar: 'تسجيل الخروج' },
  personalDetails: { en: 'Personal details', ar: 'البيانات الشخصية' },
  address: { en: 'Shipping address', ar: 'عنوان الشحن' },
  preferredLanguage: { en: 'Preferred language', ar: 'اللغة المفضّلة' },
  english: { en: 'English', ar: 'الإنجليزية' },
  arabic: { en: 'Arabic', ar: 'العربية' },
  saveDetails: { en: 'Save details', ar: 'حفظ البيانات' },
  detailsSaved: { en: 'Your details have been saved.', ar: 'تم حفظ بياناتكِ.' },
  enquiryHistory: { en: 'Your enquiries', ar: 'استفساراتكِ' },
  noEnquiries: { en: 'No enquiries yet.', ar: 'لا توجد استفسارات بعد.' },
  orders: { en: 'Order assistance', ar: 'المساعدة في الطلبات' },
  orderTrackingNote: {
    en: 'Your team-confirmed order and delivery details are shared personally.',
    ar: 'تتم مشاركة تفاصيل طلبكِ وتسليمه بعد تأكيد الفريق شخصيًا.',
  },
  admin: { en: 'Enquiry Atelier', ar: 'مشغل الاستفسارات' },
  received: { en: 'Received', ar: 'تم الاستلام' },
  in_review: { en: 'In review', ar: 'قيد المراجعة' },
  responded: { en: 'Responded', ar: 'تم الرد' },
  closed: { en: 'Closed', ar: 'مغلق' },
  loading: { en: 'Loading…', ar: 'جارٍ التحميل…' },
  heroLabel: {
    en: 'MAISON SHAMIMA — INTERNATIONAL LUXURY ABAYA COUTURE',
    ar: 'ميزون شميمة — دار عبايات الأزياء الراقية الدولية',
  },
  heroTitle: {
    en: 'Elegance, Woven Into Every Detail.',
    ar: 'الأناقة، منسوجةٌ في كل تفصيل.',
  },
  heroStatement: {
    en: 'The Art of Timeless Elegance.',
    ar: 'فنّ الأناقة الخالدة.',
  },
  heroBody: {
    en: 'Discover a world where timeless abaya elegance meets the artistry of couture. Every creation reflects a refined appreciation for craftsmanship, beauty and individuality.',
    ar: 'اكتشفي عالمًا تلتقي فيه أناقة العباءة الخالدة بفنّ الأزياء الراقية. كل إبداع يعكس تقديرًا رفيعًا للحِرفة والجمال والفرادة.',
  },
  ctaDiscover: { en: 'Explore the Collection', ar: 'استكشفي المجموعة' },
  ctaBespoke: { en: 'Discover Bespoke Couture', ar: 'اكتشفي التفصيل الخاص' },
  justArrived: { en: 'Just Arrived', ar: 'وصل حديثًا' },
  newArrivals: { en: 'New Arrivals', ar: 'الإصدارات الجديدة' },
  viewAll: { en: 'View All Creations', ar: 'عرض جميع الإبداعات' },
  explore: { en: 'The Houses Within', ar: 'عوالم الدار' },
  shopByCollection: { en: 'Collections & Couture Chapters', ar: 'المجموعات وفصول الدار' },
  discover: { en: 'Discover', ar: 'اكتشفي' },
  makersHand: { en: "The Maison's Craft", ar: 'حِرفة الدار' },
  craftTitle: { en: 'The Art Behind Every Creation.', ar: 'الفنّ الكامن وراء كل إبداع.' },
  craftBody1: {
    en: 'Every detail matters. From carefully selected fabrics to intricate embroidery and refined embellishments, the beauty of abaya couture is found in the artistry of its finishing.',
    ar: 'كل تفصيل له قيمته. من الأقمشة المنتقاة بعناية إلى التطريز الدقيق والزخارف الراقية، يكمن جمال عباءة الأزياء الراقية في إتقان لمساتها الأخيرة.',
  },
  craftBody2: {
    en: 'From graceful everyday crepe abayas to crystal-lace heirloom editions, our collections express a distinctive vision of luxury abaya couture.',
    ar: 'من عبايات الكريب الانسيابية اليومية إلى إصدارات الدانتيل الكريستالي الفاخرة، تعبّر مجموعاتنا عن رؤيةٍ متفرّدة لعالم العبايات الراقية.',
  },
  discoverCraft: { en: 'Discover Our Craft', ar: 'اكتشفي حِرفتنا' },
  signatureLabel: { en: 'The Pieces That Define Us', ar: 'القطع التي تعرّفنا' },
  signatureTitle: { en: 'Signature Abayas', ar: 'العبايات المميّزة' },
  bespokeLabel: { en: 'Made for You', ar: 'صُمّمت لكِ' },
  bespokeTitle: { en: 'An Abaya Creation That Begins With You.', ar: 'عباءةٌ تبدأ بكِ.' },
  bespokeBody: {
    en: 'Discover the beauty of a bespoke abaya shaped around your personal style, proportions and occasion.',
    ar: 'اكتشفي جمال عباءةٍ خاصّة تُصاغ حول أسلوبكِ الشخصي وتفضيلاتكِ ومناسبتكِ.',
  },
  bespokeCta: { en: 'Request a Bespoke Abaya', ar: 'اطلبي عباءةً خاصّة' },
  philosophyLabel: { en: 'Brand Story', ar: 'قصة الدار' },
  philosophyTitle: { en: 'An Expression of Timeless Elegance', ar: 'تعبيرٌ عن الأناقة الخالدة' },
  philosophy1: {
    en: 'MAISON SHAMIMA celebrates the art of luxury abaya couture through thoughtful design, refined details and an appreciation for timeless elegance. Inspired by the richness of cultural artistry and the sophistication of contemporary fashion, each abaya is designed to express individuality and grace.',
    ar: 'تحتفي ميزون شميمة بفنّ عبايات الأزياء الراقية عبر التصميم المدروس والتفاصيل المتقنة وتقدير الأناقة الخالدة. استلهامًا من ثراء الفنّ الثقافي ورقيّ الموضة المعاصرة، صُمّمت كل عباءة لتعبّر عن الفرادة والرّقي.',
  },
  philosophy2: {
    en: 'From fluid Nidha crepe editions to crystal-lace and bridal cape abayas, our collections bring together architectural silhouettes, carefully considered details and the art of hand embellishment.',
    ar: 'من عبايات الكريب الانسيابية إلى عبايات الدانتيل الكريستالي وعبايات الزفاف المطرّزة، تجمع مجموعاتنا بين القصّات الراقية والتفاصيل المدروسة وفنّ الزخرفة اليدوية.',
  },
  philosophy3: {
    en: 'We believe true luxury is not defined by excess, but by the details that make a creation unforgettable.',
    ar: 'نؤمن أن الفخامة الحقيقية لا يحدّدها الإفراط، بل تسكن التفاصيل التي تجعل الإبداع لا يُنسى.',
  },
  approachLabel: { en: 'Our Approach', ar: 'نهجنا' },
  visionLabel: { en: 'Our Vision', ar: 'رؤيتنا' },
  visionBody: {
    en: 'To establish MAISON SHAMIMA as a distinctive international name in luxury abaya couture, bringing together thoughtful design, refined craftsmanship and timeless elegance.',
    ar: 'أن ترسّخ ميزون شميمة حضورها اسمًا دوليًا متفرّدًا في عبايات الأزياء الفاخرة، يجمع بين التصميم المدروس والحِرفة الرفيعة والأناقة الخالدة.',
  },
  readStory: { en: 'Read Our Story', ar: 'اقرئي قصتنا' },
  clientsLabel: { en: 'Kind Words', ar: 'كلمات طيبة' },
  clientsTitle: { en: 'From Our Clients', ar: 'من عميلاتنا' },
  journalLabel: { en: 'The Journal', ar: 'المجلة' },
  journalTitle: { en: 'Editorial Stories', ar: 'قصص تحريرية' },
  privateLabel: { en: 'Private Client', ar: 'العميلات الخاصّات' },
  privateTitle: { en: 'Your Personal Couture Journey', ar: 'رحلتكِ الشخصية مع الأزياء' },
  privateBody: {
    en: 'For individual design enquiries, special occasions and distinctive creations, connect with our team to discuss your preferences.',
    ar: 'للاستفسارات التصميمية الفردية والمناسبات الخاصة والإبداعات المتفرّدة، تواصلي مع فريقنا لمناقشة تفضيلاتكِ.',
  },
  privateCta: { en: 'Contact Our Couture Team', ar: 'تواصلي مع فريق الأزياء' },
  shopLabel: { en: 'The Collection', ar: 'المجموعة' },
  shopTitle: { en: 'The Maison Collection', ar: 'مجموعة الدار' },
  shopIntro: {
    en: 'Abayas and sets shaped by hand embellishment, each customisable in colour, crystal and size.',
    ar: 'عبايات وأطقم تشكّلها الزخرفة اليدوية، وكلٌّ منها قابل للتخصيص في اللون والكريستال والمقاس.',
  },
  all: { en: 'All', ar: 'الكل' },
  pieces: { en: 'pieces', ar: 'قطعة' },
  sortBy: { en: 'Sort', ar: 'ترتيب' },
  sortFeatured: { en: 'Featured', ar: 'مختارة' },
  sortPriceAsc: { en: 'Price: Low to High', ar: 'السعر: من الأقل' },
  sortPriceDesc: { en: 'Price: High to Low', ar: 'السعر: من الأعلى' },
  sortName: { en: 'Name: A to Z', ar: 'الاسم: أ إلى ي' },
  badgeNew: { en: 'New', ar: 'جديد' },
  badgeBestseller: { en: 'Bestseller', ar: 'الأكثر طلبًا' },
  colour: { en: 'Colour', ar: 'اللون' },
  size: { en: 'Size', ar: 'المقاس' },
  sizeGuide: { en: 'Size Guide', ar: 'دليل المقاسات' },
  quantity: { en: 'Quantity', ar: 'الكمية' },
  addToBag: { en: 'Add to Bag', ar: 'أضيفي إلى الحقيبة' },
  added: { en: 'Added to your bag', ar: 'أُضيفت إلى حقيبتكِ' },
  selectSize: { en: 'Please select a size', ar: 'يرجى اختيار المقاس' },
  customSizing: {
    en: 'Need custom sizing? Explore Bespoke Couture',
    ar: 'تحتاجين مقاسًا خاصًا؟ استكشفي التفصيل الخاص',
  },
  whatsappEnquire: { en: 'Enquire on WhatsApp', ar: 'استفسري عبر واتساب' },
  details: { en: 'Details & Craft', ar: 'التفاصيل والحِرفة' },
  shipping: { en: 'Shipping & Returns', ar: 'الشحن والإرجاع' },
  care: { en: 'Care', ar: 'العناية' },
  fabric: { en: 'Fabric', ar: 'القماش' },
  careText: {
    en: 'Embellished pieces deserve gentle care. Please refer to the care label on your garment and consult a specialist cleaner for hand-embellished work.',
    ar: 'القطع المزخرفة تستحق عناية لطيفة. يرجى مراجعة بطاقة العناية المرفقة بالقطعة واستشارة مختص تنظيف للأعمال المطرّزة يدويًا.',
  },
  sizeGuideText: {
    en: 'Select a preferred size for your enquiry. Our team will confirm measurements and availability before your order; contact us for fit advice.',
    ar: 'اختاري المقاس المفضّل للاستفسار. يؤكد فريقنا القياسات والتوفّر قبل الطلب؛ تواصلي معنا للمساعدة في المقاس.',
  },
  related: { en: 'Related Creations', ar: 'إبداعات ذات صلة' },
  youMayLove: { en: 'You May Also Love', ar: 'قد يعجبكِ أيضًا' },
  home: { en: 'Home', ar: 'الرئيسية' },
  bagTitle: { en: 'Your Bag', ar: 'حقيبتكِ' },
  bagEmpty: { en: 'Your bag is empty.', ar: 'حقيبتكِ فارغة.' },
  subtotal: { en: 'Subtotal', ar: 'المجموع الفرعي' },
  remove: { en: 'Remove', ar: 'إزالة' },
  shippingNote: {
    en: 'Shipping, taxes and availability are confirmed by our team before you pay.',
    ar: 'يؤكد فريقنا الشحن والضرائب والتوفّر قبل الدفع.',
  },
  placeOrder: { en: 'Place Order Enquiry', ar: 'أرسلي طلب الشراء' },
  orderNote: {
    en: 'Our couture team will confirm availability, sizing and payment with you personally.',
    ar: 'سيؤكد فريق الأزياء معكِ شخصيًا التوفّر والمقاس وطريقة الدفع.',
  },
  continueShopping: { en: 'Continue Exploring', ar: 'تابعي الاستكشاف' },
  viewBag: { en: 'View Full Bag', ar: 'عرض الحقيبة الكاملة' },
  formName: { en: 'Full Name', ar: 'الاسم الكامل' },
  formEmail: { en: 'Email', ar: 'البريد الإلكتروني' },
  formPhone: { en: 'Phone / WhatsApp', ar: 'الهاتف / واتساب' },
  formCountry: { en: 'Country', ar: 'الدولة' },
  formGarment: { en: 'Garment', ar: 'نوع القطعة' },
  formOccasion: { en: 'Occasion', ar: 'المناسبة' },
  formMessage: { en: 'Your Vision', ar: 'رؤيتكِ' },
  formMessageContact: { en: 'Message', ar: 'الرسالة' },
  send: { en: 'Send Enquiry', ar: 'أرسلي الاستفسار' },
  thanks: {
    en: 'Thank you. Your enquiry has been prepared — our couture team will be in touch.',
    ar: 'شكرًا لكِ. تم تجهيز استفساركِ — وسيتواصل معكِ فريق الأزياء.',
  },
  newsletterTitle: { en: 'Correspondence from the Maison', ar: 'رسائل من الدار' },
  newsletterBody: {
    en: 'New creations and collection stories, delivered with discretion.',
    ar: 'إبداعات جديدة وقصص المجموعات، تصلكِ بكل خصوصية.',
  },
  subscribe: { en: 'Subscribe', ar: 'اشتركي' },
  subscribed: { en: 'Thank you for subscribing.', ar: 'شكرًا لاشتراككِ.' },
  footerTag: { en: 'The Art of Timeless Elegance', ar: 'فنّ الأناقة الخالدة' },
  footerMaison: { en: 'The Maison', ar: 'الدار' },
  footerClient: { en: 'Client Care', ar: 'خدمة العميلات' },
  privateServices: { en: 'Private Client Services', ar: 'خدمات العميلات الخاصّات' },
  shippingReturns: { en: 'Shipping & Returns', ar: 'الشحن والإرجاع' },
  privacy: { en: 'Privacy Policy', ar: 'سياسة الخصوصية' },
  terms: { en: 'Terms & Conditions', ar: 'الشروط والأحكام' },
  rights: { en: 'All rights reserved.', ar: 'جميع الحقوق محفوظة.' },
  usd: { en: 'USD · US Dollar', ar: 'USD · الدولار الأمريكي' },
  currencyLabel: { en: 'Currency', ar: 'العملة' },
  currencyNote: {
    en: 'Prices show estimated conversion from our USD atelier base; final payment currency and shipping are confirmed personally with your order.',
    ar: 'تُعرض الأسعار بتحويل تقديري من الدولار الأمريكي، وتُؤكَّد عملة الدفع النهائية والشحن معكِ شخصيًا عند الطلب.',
  },
  estimatedConversionNote: {
    en: 'Estimated display conversion from USD · Confirmed personally on order.',
    ar: 'سعر تقديري محوّل من الدولار · يُؤكَّد شخصيًا عند الطلب.',
  },
  regionLabel: { en: 'Shipping Destination', ar: 'وجهة الشحن' },
  theDesign: { en: 'The Design', ar: 'التصميم' },
  fabricAndDetails: { en: 'Fabric & Details', ar: 'القماش والتفاصيل' },
  theExperience: { en: 'The Experience', ar: 'التجربة' },
  productInformation: { en: 'Product Information', ar: 'معلومات القطعة' },
  enquiryReference: { en: 'Enquiry Reference', ar: 'مرجع الاستفسار' },
  continueWhatsApp: { en: 'Continue on WhatsApp', ar: 'المتابعة عبر واتساب' },
  decreaseQuantity: { en: 'Decrease quantity', ar: 'تقليل الكمية' },
  increaseQuantity: { en: 'Increase quantity', ar: 'زيادة الكمية' },
  contactSupport: {
    en: 'For individual design enquiries, special occasions and distinctive creations, connect with Maison Shamima to explore the possibilities of personalised couture.',
    ar: 'للاستفسارات التصميمية الفردية والمناسبات الخاصة والإبداعات المتفرّدة، تواصلي مع ميزون شميمة لاستكشاف إمكانات الأزياء الخاصة.',
  },
  international: { en: 'International Enquiries', ar: 'استفسارات دولية' },
  viewImage: { en: 'View image', ar: 'عرض الصورة' },
  zoomImage: { en: 'View full screen', ar: 'عرض بملء الشاشة' },
  zoomIn: { en: 'Zoom in', ar: 'تكبير' },
  zoomOut: { en: 'Zoom out', ar: 'تصغير' },
  previousImage: { en: 'Previous image', ar: 'الصورة السابقة' },
  nextImage: { en: 'Next image', ar: 'الصورة التالية' },
  selectYourSize: { en: 'Select Your Size', ar: 'اختاري مقاسكِ' },
  selectedColour: { en: 'Colour', ar: 'اللون' },
  customShadeNote: {
    en: 'Custom shades and crystal placements available via Bespoke consultation',
    ar: 'تتوفر درجات ألوان وتفاصيل كريستال مخصّصة عبر استشارة التفصيل الخاص',
  },
  sizeGuideTitle: { en: 'The Maison Size Guide', ar: 'دليل مقاسات الدار' },
  sizeGuideSubtitle: {
    en: 'A considered fit for every creation.',
    ar: 'مقاسٌ مدروس لكل إبداع.',
  },
  sizeGuideReferenceNote: {
    en: 'Reference sizing for Maison Shamima luxury abaya silhouettes. Exact garment measurements are confirmed personally by our couture team before production or dispatch.',
    ar: 'مرجع مقاسات تقريبي لعبايات ميزون شميمة. يؤكد فريق الأزياء لدينا القياسات الدقيقة معكِ شخصيًا قبل التنفيذ أو الشحن.',
  },
  howToMeasure: { en: 'How to Measure', ar: 'كيفية أخذ القياسات' },
  centimetres: { en: 'CM', ar: 'سم' },
  inches: { en: 'IN', ar: 'إنش' },
  measurementBust: { en: 'Bust', ar: 'الصدر' },
  measurementWaist: { en: 'Waist', ar: 'الخصر' },
  measurementHip: { en: 'Hip', ar: 'الورك' },
  measurementLength: { en: 'Length', ar: 'الطول' },
  measureStep1Title: { en: 'Bust & Waist', ar: 'الصدر والخصر' },
  measureStep1Body: {
    en: 'Measure comfortably around the fullest part of the bust and natural waistline without pulling tight.',
    ar: 'قيسي برفق حول أعرض نقطة في الصدر ومحيط الخصر الطبيعي دون شدّ.',
  },
  measureStep2Title: { en: 'Abaya Length', ar: 'طول العباءة' },
  measureStep2Body: {
    en: 'Measure straight from the highest point of the shoulder down to your preferred ankle or heel length.',
    ar: 'قيسي بشكل مستقيم من أعلى نقطة في الكتف حتى الطول المفضّل عند الكاحل أو الحذاء.',
  },
  measureStep3Title: { en: 'Tailored Adjustments', ar: 'التعديل الخاص' },
  measureStep3Body: {
    en: 'Need petite, tall, or custom proportions? Our atelier tailors length and sleeve drape on request.',
    ar: 'هل ترغبين بطولٍ أو أبعاد مخصّصة؟ يتيح مشغلنا تعديل الطول والأكمام عند الطلب.',
  },
  needFitAdvice: { en: 'Request Personal Fit Advice', ar: 'اطلبي استشارة المقاس الشخصي' },
  priveEyebrow: { en: 'Private Client Concierge', ar: 'خدمة العميلات الخاصّات' },
  priveTitle: { en: 'Maison Shamima Privé', ar: 'ميزون شميمة بريفيه' },
  priveIntro: {
    en: 'Discreet, one-to-one couture attention designed around your wardrobe, celebrations and international schedule.',
    ar: 'عنايةٌ خاصّة ومباشرة تُصاغ حول خزانتكِ ومناسباتكِ وجدولكِ الدولي بكل خصوصية.',
  },
  priveCtaPrimary: { en: 'Connect With Our Concierge', ar: 'تواصلي مع مستشارة الدار' },
  priveCtaSecondary: { en: 'Book Bespoke Consultation', ar: 'احجزي استشارة تفصيل خاص' },
  atelierShowcaseLabel: { en: 'Maison Architectural Study', ar: 'دراسة الدار المعمارية' },
  atelierShowcaseTitle: {
    en: 'Sculpted in Light, Finished by Hand.',
    ar: 'منحوتةٌ بالضوء، ومُتقنةٌ باليد.',
  },
  atelierShowcaseBody: {
    en: 'Our architectural arches, serene symmetry and draped silk proportions honour Middle Eastern heritage through a Parisian couture lens.',
    ar: 'تحتفي الأقواس المعمارية والتناظر الهادئ وانسيابية الحرير بالإرث الشرقي عبر حسّ الأزياء الباريسية الراقية.',
  },
  chooseSignatureShade: {
    en: 'Choose Your Signature Shade',
    ar: 'اختاري درجتكِ المميّزة',
  },
  exploreColoursFabrics: {
    en: 'Explore Colours & Fabrics',
    ar: 'استكشفي الألوان والأقمشة',
  },
  explorePalettePopover: {
    en: 'Explore Full Shade Palette',
    ar: 'استعرضي لوحة الألوان الكاملة',
  },
  requestBespokeCreation: {
    en: 'Request a Bespoke Creation',
    ar: 'اطلبي إبداعًا خاصًا',
  },
  personalCoutureTitle: {
    en: 'Your Personal Couture Experience',
    ar: 'تجربتكِ الشخصية في الأزياء الراقية',
  },
  personalCoutureBody: {
    en: 'Discover a more personal expression of elegance. Explore refined designs, select your preferred details and begin a bespoke journey created around your individual style.',
    ar: 'اكتشفي تعبيرًا أكثر خصوصية عن الأناقة. استكشفي التصاميم الراقية، واختاري تفاصيلكِ المفضّلة وابدئي رحلة تفصيلٍ تُصاغ حول أسلوبكِ.',
  },
  requestPrivateConsultation: {
    en: 'Request a Private Consultation',
    ar: 'اطلبي استشارة خاصة',
  },
  recentlyViewed: { en: 'Recently Viewed', ar: 'شوهدت مؤخرًا' },
  compareCreations: { en: 'Compare Creations', ar: 'مقارنة الإبداعات' },
  addToCompare: { en: 'Compare', ar: 'مقارنة' },
  addedToCompare: { en: 'Added to Comparison', ar: 'أُضيفت إلى المقارنة' },
  removedFromCompare: { en: 'Removed from Comparison', ar: 'أُزيلت من المقارنة' },
  shareCreation: { en: 'Share Creation', ar: 'مشاركة الإبداع' },
  linkCopied: { en: 'Creation link copied', ar: 'تم نسخ رابط الإبداع' },
  embellishmentPref: {
    en: 'Embellishment & Crystal Preference',
    ar: 'تفضيل الزخرفة والكريستال',
  },
  sleeveStylePref: { en: 'Sleeve Silhouette', ar: 'قصّة الأكمام' },
  lengthPref: { en: 'Garment Length', ar: 'طول التصميم' },
  customNotesPlaceholder: {
    en: 'Optional colour, crystal or fit notes…',
    ar: 'ملاحظات اختيارية حول اللون أو الكريستال أو المقاس…',
  },
  madeToOrderNote: {
    en: 'Made-to-order atelier shade — garment silhouette photographed in signature edition.',
    ar: 'درجة لون تُنفّذ حسب الطلب — التصميم معروض باللون الأساسي المصوَّر.',
  },
  photographedEdition: {
    en: 'Signature photographed colourway',
    ar: 'الإصدار الأساسي المصوَّر',
  },
  photographedStatus: { en: 'Photographed Edition', ar: 'اللون المصوَّر' },
  madeToOrderStatus: { en: 'Made to Order Shade', ar: 'تُنفّذ حسب الطلب' },
  invalidEmail: {
    en: 'Please enter a valid email address.',
    ar: 'يرجى إدخال بريد إلكتروني صحيح.',
  },
  availabilityFilter: { en: 'Availability', ar: 'التوفّر' },
  priceRange: { en: 'Price', ar: 'السعر' },
  wholesaleEnquiry: { en: 'Wholesale & Stockists', ar: 'طلبات البوتيك والجملة' },
  privacyPreferences: { en: 'Cookie & Privacy', ar: 'الخصوصية وملفات الارتباط' },
  customShadeRequest: { en: 'Request Custom Shade', ar: 'طلب لون مخصّص' },
  colourConfirmationRequired: {
    en: 'Custom atelier shade · Subject to dye confirmation prior to production.',
    ar: 'لون مخصّص من المشغل · يخضع لتأكيد توفر الصباغة قبل التنفيذ.',
  },
  atelierFilmEyebrow: { en: 'Atelier in Motion', ar: 'المشغل في حركة' },
  atelierFilmTitle: { en: 'Couture Movement & Beadwork Films', ar: 'أفلام الدار وتفاصيل التطريز' },
  atelierFilmBody: {
    en: 'Observe each hand-placed crystal, lace panel, and fluid crepe drape in natural daylight and evening light.',
    ar: 'شاهدي انسيابية الأقمشة ولمعان الكريستال المثبّت يدويًا في إضاءة النهار والمساء.',
  },
  atelierFilmAll: { en: 'All Abaya Films', ar: 'جميع أفلام العبايات' },
  atelierFilmBeadwork: { en: 'Handbeaded', ar: 'التطريز اليدوي' },
  atelierFilmLace: { en: 'Crystal Lace', ar: 'الدانتيل الكريستالي' },
  atelierFilmLookbook: { en: 'Evening Lookbook', ar: 'إطلالات المساء' },
  atelierFilmExplorePiece: { en: 'Explore This Abaya', ar: 'استكشفي العباءة' },
  atelierFilmPrev: { en: 'Previous reel', ar: 'الفيديو السابق' },
  atelierFilmNext: { en: 'Next reel', ar: 'الفيديو التالي' },
  atelierFilmLabel: { en: 'Atelier Vertical Reel', ar: 'فيلم المشغل العمودي' },
  fullscreenFilm: { en: 'Expand film', ar: 'تكبير العرض' },
  swipeReelsHint: { en: 'Swipe or use controls to explore reels', ar: 'اسحبي أو استخدمي الأسهم لتصفّح الأفلام' },
  worldOfMaisonLabel: {
    en: 'The Maison Cinema · Six Chapters',
    ar: 'سينما الدار · ستة فصول',
  },
  worldOfMaisonTitle: {
    en: 'The World of Maison Shamima',
    ar: 'عالم ميزون شميمة',
  },
  worldOfMaisonIntro: {
    en: 'Step inside six curated chapters exploring our signature abayas, hand embroidery, crystal lace, bridal cape abayas, craftsmanship, and bespoke experience.',
    ar: 'تأمّلي ستة فصولٍ مختارة تكشف عباياتنا المميّزة وفنّ التطريز اليدوي والدانتيل الكريستالي وعبايات الزفاف والحِرفة وتجربة التفصيل الخاص.',
  },
  watchChapter: { en: 'Watch Chapter', ar: 'شاهدي الفصل' },
  heroPauseFilm: { en: 'Pause campaign film', ar: 'إيقاف فيلم الحملة مؤقتًا' },
  heroPlayFilm: { en: 'Play campaign film', ar: 'تشغيل فيلم الحملة' },
  playVideo: { en: 'Play film', ar: 'تشغيل' },
  pauseVideo: { en: 'Pause film', ar: 'إيقاف مؤقت' },
  muteAudio: { en: 'Mute sound', ar: 'كتم الصوت' },
  unmuteAudio: { en: 'Enable sound', ar: 'تفعيل الصوت' },
  volumeLabel: { en: 'Volume level', ar: 'مستوى الصوت' },
  videoPlaceholderTag: { en: 'Editable Film Slot', ar: 'مساحة فيلم قابلة للتعديل' },
  videoPlaceholderNotice: {
    en: 'This curated chapter slot is ready for a campaign film upload via the Maison Shamima Atelier Admin panel.',
    ar: 'هذه المساحة جاهزة لرفع فيلم الحملة عبر لوحة إدارة مشغل ميزون شميمة.',
  },
  craftFilmLabel: { en: 'Craftsmanship Study', ar: 'دراسة الحِرفة' },
  craftFilmSubtitle: {
    en: 'Verified garment study — observe hand-applied bead density, clean collar tailoring, and split-cuff drape without added embellishments or filters.',
    ar: 'دراسة واقعية للقطعة — استعرضي كثافة التطريز اليدوي، وإتقان الياقة، وانسيابية الأكمام دون مؤثرات مصطنعة.',
  },
  craftFilmChapter1: { en: '01 · Aurora Crystal Collars', ar: '01 · ياقات الكريستال المتألّق' },
  craftFilmChapter2: { en: '02 · Hand-Knotted Seams', ar: '02 · درزات التطريز اليدوي' },
  craftFilmChapter3: { en: '03 · Lavender Baguette Placement', ar: '03 · تثبيت كريستال اللافندر' },
  craftFilmChapter4: { en: '04 · Split-Sleeve Drape & Lace', ar: '04 · انسيابية الأكمام والدانتيل' },
  buyNow: { en: 'Buy Now', ar: 'اشتري الآن' },
  proceedToCheckout: { en: 'Proceed to Checkout', ar: 'إتمام الطلب مباشرة' },
  directCheckoutTitle: { en: 'Private Client Checkout', ar: 'إتمام الطلب المباشر' },
  directCheckoutEyebrow: { en: 'Direct Atelier Order', ar: 'طلب مباشر من الدار' },
  directCheckoutSubtitle: {
    en: 'Complete your delivery details below to confirm your order directly with Maison Shamima.',
    ar: 'أكملي تفاصيل التوصيل أدناه لتأكيد طلبكِ مباشرة مع ميزون شميمة.',
  },
  fabricShadeChart: { en: 'Atelier Fabric Colour Shades Chart', ar: 'لوحة ألوان أقمشة الدار الموحّدة' },
  allShadesCount: { en: 'All Shades', ar: 'كل الألوان' },
  quickViewBuy: { en: 'Quick Select & Buy', ar: 'اختيار سريع وشراء' },
  paymentMethodLabel: { en: 'Preferred Payment & Confirmation', ar: 'طريقة الدفع والتأكيد المفضّلة' },
  shippingDetailsLabel: { en: 'Client & Delivery Details', ar: 'بيانات العميلة والتوصيل' },
  cityLabel: { en: 'City / Emirate', ar: 'المدينة / الإمارة' },
  postalLabel: { en: 'Postal / ZIP Code', ar: 'الرمز البريدي' },
  streetAddressLabel: { en: 'Street Address & Villa / Suite', ar: 'العنوان الكامل / رقم المبنى والشقة' },
  orderNotesLabel: { en: 'Tailoring & Delivery Notes (Optional)', ar: 'ملاحظات التفصيل أو التوصيل (اختياري)' },
  placeDirectOrder: { en: 'Confirm & Place Order', ar: 'تأكيد وإرسال الطلب' },
  placingOrder: { en: 'Confirming Atelier Order…', ar: 'جارٍ تأكيد الطلب…' },
  orderConfirmedTitle: { en: 'Order Confirmed', ar: 'تم تأكيد طلبكِ' },
  orderConfirmedEyebrow: { en: 'Maison Shamima Atelier Receipt', ar: 'إيصال طلب ميزون شميمة' },
  orderConfirmedMessage: {
    en: 'Thank you. Your direct order has been registered with our master atelier for priority preparation and international express dispatch.',
    ar: 'شكرًا لكِ. تم تسجيل طلبكِ المباشر لدى مشغلنا الرئيسي للتحضير الفوري والشحن الدولي السريع.',
  },
  orderSummaryTitle: { en: 'Order Summary', ar: 'ملخص الطلب' },
  complimentaryExpressShipping: { en: 'Complimentary Express Courier', ar: 'شحن دولي سريع مجاني' },
  complimentaryPackaging: { en: 'Silk Garment Bag & Packaging', ar: 'حقيبة حفظ حريرية وتغليف فاخر' },
  orderTotalLabel: { en: 'Order Total', ar: 'الإجمالي النهائي' },
  printReceipt: { en: 'Print / Save Receipt', ar: 'طباعة / حفظ الإيصال' },
  abayaLengthHint: { en: 'Abaya length sizing (52–60)', ar: 'مقاسات الطول الخليجية (52–60)' },
  craftBespokeFinishTitle: {
    en: 'Bespoke Proportion & Steam Finishing',
    ar: 'القياس الخاص والكيّ البخاري النهائي',
  },
  craftBespokeFinishBody: {
    en: 'Every finished abaya undergoes individual length calibration, concealed seam binding, steam-pressing on cedar forms, and signature silk garment-bag presentation prior to worldwide courier dispatch.',
    ar: 'تخضع كل عباءة قبل الشحن لمراجعة الطول الخاص، وتبطين الحواف الداخلية، والكيّ البخاري المتقن، ثم التغليف في حقيبة حفظ حريرية مخصّصة.',
  },
  notFoundEyebrow: { en: 'Error 404 · Maison Shamima', ar: 'خطأ 404 · ميزون شميمة' },
  notFoundTitle: {
    en: 'This Atelier Page Could Not Be Found.',
    ar: 'تعذّر العثور على هذه الصفحة.',
  },
  notFoundBody: {
    en: 'The abaya creation or salon chapter you requested may have moved or is no longer active. Explore our current abaya collections or request a bespoke consultation.',
    ar: 'قد تكون الصفحة أو القطعة المطلوبة قد نُقلت أو أُرشفت. تصفّحي تشكيلة العبايات الحالية أو احجزي استشارة تفصيل خاص.',
  },
  trackOrder: { en: 'Track Order', ar: 'تتبّع الطلب' },
  trackOrderEyebrow: { en: 'Client Dispatch Service', ar: 'خدمة متابعة الشحن' },
  trackOrderIntro: {
    en: 'Enter your Maison Shamima order reference and the email address used at checkout to view live atelier preparation and courier tracking.',
    ar: 'أدخلي مرجع طلبكِ من ميزون شميمة والبريد الإلكتروني المسجّل عند الطلب لمتابعة حالة التحضير والتوصيل.',
  },
  orderReferenceLabel: { en: 'Order Reference', ar: 'مرجع الطلب' },
  checkOrderStatus: { en: 'Check Order Status', ar: 'عرض حالة الطلب' },
  checkingOrderStatus: { en: 'Retrieving Order…', ar: 'جارٍ البحث عن الطلب…' },
  askConcierge: { en: 'Ask Private Client Concierge', ar: 'استشارة خدمة العميلات الخاصّات' },
  viewAllResults: { en: 'View all matching results', ar: 'عرض جميع النتائج المطابقة' },
  shopSearchPlaceholder: { en: 'Search abayas, fabrics or shades…', ar: 'ابحثي عن عباءة أو قماش أو لون…' },
  lowStockNotice: { en: 'Limited atelier availability', ar: 'كمية محدودة في المشغل' },
  alreadySubscribed: { en: 'You are already registered with Maison Shamima.', ar: 'بريدكِ الإلكتروني مسجّل بالفعل لدى ميزون شميمة.' },
  subscribeFailed: { en: 'Unable to register subscription right now. Please try again.', ar: 'تعذّر تسجيل الاشتراك حاليًا. يرجى المحاولة مجددًا.' },
  codGccNote: {
    en: 'Cash on Delivery is available exclusively within the UAE and GCC. For international orders, please select Encrypted Card Link or Direct Bank Wire.',
    ar: 'الدفع عند الاستلام متاح حصريًا داخل الإمارات ودول الخليج. للطلبات الدولية يرجى اختيار رابط الدفع الإلكتروني أو التحويل البنكي.',
  },
} as const;

export type TranslationKey = keyof typeof DICTIONARY;

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;
  pick: (text: LocalizedText) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const LANG_STORAGE_KEY = 'maison-shamima-lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') {
        setLangState(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const t = (key: TranslationKey) => DICTIONARY[key][lang];
  const pick = (text: LocalizedText) => text[lang];

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, pick }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider');
  return ctx;
}
