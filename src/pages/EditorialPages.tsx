import { Link } from 'react-router-dom';
import { AlpanaFlourish, CrochetArtwork } from '../components/CrochetArtwork';
import { useCatalog } from '../contexts/CatalogContext';
import { formatBdt } from '../lib/pricing';
import { useStore } from '../store/useStore';

export function OurStoryPage() {
  const lang = useStore((s) => s.lang);
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="rounded-[24px] bg-[#F6DFE8]/65 border border-[#DCC1B8] p-8 sm:p-12 space-y-4">
        <AlpanaFlourish className="w-32 h-5" />
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#604C45]">
          {lang === 'bn'
            ? 'একটি রোদমাখা টেবিল, কিছু নরম সুতা আর ইতোয়ার গল্প'
            : 'A sunlit table, soft yarn, and the story of itoya'}
        </h1>
        <p className="text-base sm:text-lg leading-relaxed text-[#6F5A52]">
          {lang === 'bn'
            ? 'ইতোয়া মানেই হাতের ছোঁয়ায় একটুখানি জাদু। ঢাকায় আমাদের ছোট্ট স্টুডিওতে প্রতিটি ফুল, পুতুল ও জামদানি মোটিফের পাউচ ধীরস্থির যত্নে বোনা হয়—যেন উপহারটি প্রিয়জনের হাতে পৌঁছালে মানুষের হাতের মমতা টের পাওয়া যায়।'
            : 'itoya began with a simple wish: to make gifts that feel like a handwritten note tucked inside a ribbon-tied parcel. In our Dhaka studio, every tulip petal, woodland bunny, and Jamdani-inspired pouch is crocheted loop by loop without rushing.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="aspect-[4/3] rounded-[20px] overflow-hidden border border-[#DCC1B8]">
          <CrochetArtwork
            artworkKey="jamdani-pouch"
            alt="Bangladeshi heritage inspired Jamdani motif pouch"
            className="w-full h-full"
          />
        </div>
        <div className="space-y-4">
          <h2 className="font-display text-3xl font-semibold text-[#604C45]">
            {lang === 'bn'
              ? 'বাংলার কারুশিল্পের কোমল অনুপ্রেরণা'
              : 'Rooted in Bangladeshi craft memory'}
          </h2>
          <p className="text-base leading-relaxed text-[#6F5A52]">
            {lang === 'bn'
              ? 'আমাদের নকশায় জড়িয়ে থাকে বাংলার উঠোনের আলপনা, জামদানির জ্যামিতিক বুনন এবং নকশিকাঁথার স্নেহময় সেলাই।'
              : 'We draw quiet inspiration from courtyard alpana florals, Dhakai Jamdani diamond geometry, and nakshi kantha running stitches—translating familiar warmth into keepsakes meant to live on desks, totes, and bedside shelves.'}
          </p>
          <Link
            to="/collections/flower-bouquets"
            className="itoya-btn-primary inline-block px-6 py-2.5 text-sm"
          >
            {lang === 'bn' ? 'কালেকশন দেখুন' : 'Explore our collections'}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CareFaqPage() {
  const lang = useStore((s) => s.lang);
  const { settings } = useCatalog();

  const faqs =
    lang === 'bn'
      ? [
          {
            q: 'হাতে বোনা ফুল ও পুতুল কীভাবে পরিষ্কার করব?',
            a: 'হালকা ঠান্ডা পানিতে মাইল্ড সাবান গুলে আলতো হাতে ধুয়ে তোয়ালেতে চেপে পানি ঝরান এবং ছায়ায় সমতল জায়গায় শুকান। কখনো রিং বা মোচড়াবেন না।',
          },
          {
            q: 'তৈরি করতে ও ডেলিভারিতে কত দিন লাগে?',
            a: `রেডি স্টক ${settings.readyLeadTimeBn}, কাস্টম ও মেইড টু অর্ডার ${settings.customLeadTimeBn}, এবং কার্ডিগান/বড় পোশাক ${settings.wearablesLeadTimeBn} সময় নেয়। ঢাকার ভেতরে ডেলিভারি ${formatBdt(settings.dhakaDeliveryFee, 'bn')} এবং ঢাকার বাইরে ${formatBdt(settings.outsideDhakaDeliveryFee, 'bn')}।`,
          },
          {
            q: 'ক্যাশ অন ডেলিভারি কি সব পণ্যে পাওয়া যায়?',
            a: `শুধুমাত্র রেডি স্টক অর্ডারে সম্পূর্ণ ক্যাশ অন ডেলিভারি (COD) পাওয়া যায়। মেইড টু অর্ডার পণ্যে ${settings.advancePercent}% অগ্রিম পেমেন্ট বিকাশ, নগদ বা কার্ডে পরিশোধ করতে হয়।`,
          },
        ]
      : [
          {
            q: 'How do I care for crochet blooms and plushies?',
            a: 'Dust bouquets gently with a soft dry brush or cool hairdryer airflow. For plushies and pouches, hand-wash in cool water with mild soap, press excess water into a cotton towel, and dry flat in the shade—never wring.',
          },
          {
            q: 'How long do preparation and delivery take?',
            a: `Ready-to-ship pieces dispatch within ${settings.readyLeadTimeEn}; custom blooms & pouches take ${settings.customLeadTimeEn}; wearables take ${settings.wearablesLeadTimeEn}. Delivery is ${formatBdt(settings.dhakaDeliveryFee, 'en')} inside Dhaka and ${formatBdt(settings.outsideDhakaDeliveryFee, 'en')} outside Dhaka.`,
          },
          {
            q: 'When is Cash on Delivery available?',
            a: `Orders containing only ready-to-ship stock can use full Cash on Delivery (after a quick SMS confirmation). Orders with made-to-order pieces require a ${settings.advancePercent}% advance payment via bKash, Nagad, or Visa/Mastercard, with the remainder payable on delivery.`,
          },
        ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="rounded-[24px] bg-[#EDE3D5]/60 border border-[#DCC1B8] p-8">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#604C45]">
          {lang === 'bn' ? 'যত্ন ও সাধারণ প্রশ্নোত্তর' : 'Care guide & FAQ'}
        </h1>
      </div>

      <div className="space-y-4">
        {faqs.map((item, idx) => (
          <div
            key={idx}
            className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 space-y-2"
          >
            <h2 className="font-display text-2xl font-semibold text-[#604C45]">
              {item.q}
            </h2>
            <p className="text-sm sm:text-base text-[#6F5A52] leading-relaxed">
              {item.a}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
