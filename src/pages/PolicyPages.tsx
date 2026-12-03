import React from 'react';
import { INTERNATIONAL_REGIONS } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { PageHero } from '../components/Motion';

export function ShippingReturnsPage() {
  const { lang, pick, t } = useLang();
  const isAr = lang === 'ar';

  return (
    <>
      <PageHero
        label={t('footerClient')}
        title={t('shippingReturns')}
      />
      <section className="mx-auto max-w-2xl space-y-6 px-6 pb-28 text-sm leading-relaxed text-[#594630] md:text-base">
        {isAr ? (
          <>
            <p>
              نوفر شحنًا دوليًا مجانيًا إلى جميع الوجهات. تختلف مدة الإعداد والشحن حسب كل
              إبداع وتظهر بوضوح في صفحة كل قطعة؛ بينما تتطلّب عبايات الزفاف فترة تنفيذ لا تقل
              عن 4 أسابيع بالإضافة إلى مدة التوصيل.
            </p>
            <p>
              نقبل الإرجاع المجاني خلال 14 يومًا من تاريخ الاستلام، بشرط أن تكون القطعة غير
              مرتداة ومرفقة بعبوتها وتغليفها الأصلي.
            </p>
            <p>
              لأي استفسار حول طلبكِ أو الشحن الدولي، يرجى التواصل مباشرة مع فريق الأزياء عبر
              واتساب أو نموذج الاستفسار الخاص.
            </p>
          </>
        ) : (
          <>
            <p>
              We offer complimentary worldwide shipping. Dispatch times vary by creation and
              are shown on each product page; bridal pieces require a longer production
              period (at least 4 weeks plus delivery).
            </p>
            <p>
              Complimentary returns are accepted within 14 days of delivery. Items must be
              unworn and returned with their original packaging.
            </p>
            <p>
              For any questions about an order, please contact our couture team directly via
              WhatsApp or our private client enquiry form.
            </p>
          </>
        )}
        <div className="border-t border-[#E8DCC8] pt-6">
          <p className="eyebrow text-[#14120F]">
            {isAr ? 'الوجهات الدولية المشمولة' : 'International Destinations Served'}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-[#594630]">
            {INTERNATIONAL_REGIONS.map((r) => pick(r.name)).join(' · ')}
          </p>
        </div>
      </section>
    </>
  );
}

export function PrivacyPage() {
  const { lang, t } = useLang();
  const isAr = lang === 'ar';

  return (
    <>
      <PageHero label={t('footerClient')} title={t('privacy')} />
      <section className="mx-auto max-w-2xl space-y-5 px-6 pb-28 text-sm leading-relaxed text-[#594630] md:text-base">
        {isAr ? (
          <>
            <p>
              تحترم ميزون شميمة خصوصيتكِ الكاملة. تُستخدم المعلومات التي تشاركينها معنا عبر
              الاستفسارات أو الطلبات أو النشرة البريدية فقط للردّ عليكِ وتنفيذ طلبكِ وإطلاعكِ
              على المستجدات التي تطلبينها.
            </p>
            <p>
              نحن لا نبيع بياناتكِ الشخصية لأي طرف ثالث. لطلب الاطلاع على بياناتكِ أو حذفها،
              تواصلي مع فريق خدمة العميلات الخاصّات لدينا.
            </p>
          </>
        ) : (
          <>
            <p>
              Maison Shamima respects your privacy. Information you share with us through
              enquiries, orders or our newsletter is used only to respond to you, fulfil
              your order and keep you informed when you have asked us to.
            </p>
            <p>
              We do not sell your personal information. To ask about or remove the
              information we hold, please contact our couture team.
            </p>
          </>
        )}
      </section>
    </>
  );
}

export function TermsPage() {
  const { lang, t } = useLang();
  const isAr = lang === 'ar';

  return (
    <>
      <PageHero label={t('footerClient')} title={t('terms')} />
      <section className="mx-auto max-w-2xl space-y-5 px-6 pb-28 text-sm leading-relaxed text-[#594630] md:text-base">
        {isAr ? (
          <>
            <p>
              بإرسال طلب أو استفسار إلى ميزون شميمة فإنكِ توافقين على هذه الشروط. تُعرض
              الأسعار بالدولار الأمريكي (USD)، ويؤكد فريق الأزياء لدينا المقاسات والتوفّر
              وتفاصيل الدفع معكِ شخصيًا.
            </p>
            <p>
              تُنفّذ الإبداعات المصمّمة حسب الطلب والتفصيل الخاص وفق مواصفاتكِ، وتخضع
              عمليات الإرجاع لسياسة الشحن والإرجاع الخاصة بالدار.
            </p>
          </>
        ) : (
          <>
            <p>
              By placing an order or enquiry with Maison Shamima you agree to these terms.
              Prices are shown in US dollars. Orders are confirmed by our couture team, who
              will agree sizing, availability and payment with you directly.
            </p>
            <p>
              Made-to-order and bespoke creations are produced to your specifications.
              Returns follow our Shipping &amp; Returns policy.
            </p>
          </>
        )}
      </section>
    </>
  );
}
