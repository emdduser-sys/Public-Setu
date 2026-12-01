import { db } from '../db/index.ts';
import {
  announcements,
  awarenessArticles,
  departments,
  processingPartners,
  websiteSettings,
} from '../db/schema.ts';
import { count } from 'drizzle-orm';

let seededOnce = false;

export async function ensureReferenceData(): Promise<void> {
  if (seededOnce) return;

  try {
    // 1. Website Settings
    const [{ value: settingsCount }] = await db.select({ value: count() }).from(websiteSettings);
    if (Number(settingsCount) === 0) {
      await db.insert(websiteSettings).values({
        projectEmail: 'contact@publicsetu.org.example',
        projectPhone: '+91-11-2300-0000 (Configuration Pending)',
        officeAddress: 'PUBLIC SETU Civic Coordination Desk, Institutional Zone (Configure in Team Settings)',
        workingHoursEn: 'Monday – Saturday, 09:30 AM – 06:00 PM IST',
        workingHoursHi: 'सोमवार – शनिवार, सुबह 09:30 – शाम 06:00 बजे (IST)',
        descriptionEn:
          'A digital platform connecting citizens, civic services, authorised organisations and waste-processing facilities.',
        descriptionHi:
          'नागरिकों, नागरिक सेवाओं, अधिकृत संगठनों और अपशिष्ट-प्रसंस्करण सुविधाओं को जोड़ने वाला एक डिजिटल मंच।',
        footerTextEn:
          'PUBLIC SETU is an independent digital civic-coordination platform. It is not an official government portal unless formally authorised.',
        footerTextHi:
          'PUBLIC SETU एक स्वतंत्र डिजिटल नागरिक-समन्वय मंच है। औपचारिक रूप से अधिकृत होने तक यह कोई आधिकारिक सरकारी पोर्टल नहीं है।',
        maxFileSizeMb: 5,
        maxFilesPerSubmission: 5,
        supportedLanguages: 'en,hi',
      });
    }

    // 2. Departments (reference routing units clearly marked pending external cooperation)
    const [{ value: deptCount }] = await db.select({ value: count() }).from(departments);
    if (Number(deptCount) === 0) {
      await db.insert(departments).values([
        {
          name: 'Water Supply & Pipeline Coordination Desk',
          code: 'DEPT-WATER',
          categoryScope: 'waterwatch',
          contactEmail: 'water-desk@publicsetu.org.example',
          description: 'Reviews WaterWatch pipeline leakages, broken public taps, and water wastage reports.',
          isExternalPending: true,
          isActive: true,
        },
        {
          name: 'Solid Waste & Urban Cleanliness Desk',
          code: 'DEPT-WASTE',
          categoryScope: 'wastewatch',
          contactEmail: 'waste-desk@publicsetu.org.example',
          description: 'Reviews WasteWatch garbage dumping, overflowing bins, and plastic litter reports.',
          isExternalPending: true,
          isActive: true,
        },
        {
          name: 'Drainage & Public Sanitation Desk',
          code: 'DEPT-DRAIN',
          categoryScope: 'draincare',
          contactEmail: 'drain-desk@publicsetu.org.example',
          description: 'Reviews DrainCare blocked drains, waterlogging, and sanitation infrastructure issues.',
          isExternalPending: true,
          isActive: true,
        },
        {
          name: 'Civic Coordination & Escalation Desk',
          code: 'DEPT-GENERAL',
          categoryScope: 'general',
          contactEmail: 'coordination@publicsetu.org.example',
          description: 'Handles multi-category civic issues and external municipal liaison.',
          isExternalPending: true,
          isActive: true,
        },
      ]);
    }

    // 3. Awareness Articles (8 core educational modules in English & Hindi)
    const [{ value: articleCount }] = await db.select({ value: count() }).from(awarenessArticles);
    if (Number(articleCount) === 0) {
      await db.insert(awarenessArticles).values([
        {
          slug: 'water-conservation',
          topic: 'Water Conservation',
          titleEn: 'Stopping Public Tap & Pipeline Wastage Early',
          titleHi: 'सार्वजनिक नल और पाइपलाइन से पानी की बर्बादी को समय रहते रोकना',
          summaryEn:
            'Even a slow public tap drip wastes thousands of litres monthly. Learn how prompt reporting and rainwater harvesting protect local water tables.',
          summaryHi:
            'एक धीमा टपकता नल भी हर महीने हजारों लीटर पानी बर्बाद करता है। जानें कि समय पर रिपोर्टिंग और वर्षा जल संचयन स्थानीय जल स्तर की रक्षा कैसे करते हैं।',
          bodyEn:
            'Freshwater infrastructure depends on both civic maintenance and vigilant communities. When reporting a leaking valve or overflowing overhead tank on WaterWatch, include clear landmark details and photographs showing water flow so review teams can classify urgency accurately.\n\nAt home and in residential societies, install aerators on taps, inspect cistern floats quarterly, and channel roof rainwater into recharge pits.',
          bodyHi:
            'पेयजल बुनियादी ढाँचा नागरिक रखरखाव और जागरूक समुदाय दोनों पर निर्भर करता है। WaterWatch पर रिसाव की रिपोर्ट करते समय स्पष्ट स्थान चिह्न और फोटो संलग्न करें ताकि समीक्षा टीम सटीक आकलन कर सके।\n\nघरों और सोसाइटियों में नलों पर एरेटर लगाएं, टंकियों की नियमित जांच करें और छत के वर्षा जल को रिचार्ज पिट में भेजें।',
          isPublished: true,
          sortOrder: 1,
        },
        {
          slug: 'waste-segregation',
          topic: 'Waste Segregation',
          titleEn: 'Source Segregation: Wet, Dry, and Sanitary Streams',
          titleHi: 'स्रोत पर कचरा पृथक्करण: गीला, सूखा और सैनिटरी कचरा',
          summaryEn:
            'Mixing biodegradable kitchen scraps with plastics contaminates both streams and prevents composting and clean recycling.',
          summaryHi:
            'गीले रसोई कचरे को प्लास्टिक के साथ मिलाने से दोनों प्रकार के कचरे की रीसाइक्लिंग और खाद निर्माण बाधित होता है।',
          bodyEn:
            'Keep three clearly labelled containers at the source: Green for biodegradable organic waste (peels, cooked leftovers, garden trimmings), Blue for clean dry recyclables (paper, cardboard, glass, rigid plastics, metals), and Red/covered bins for sanitary and domestic hazardous items.\n\nClean, uncontaminated organic streams can be registered directly through OrganicConnect for composting or biogas partners.',
          bodyHi:
            'स्रोत पर तीन अलग डिब्बे रखें: हरे डिब्बे में जैविक कचरा (सब्जी-फल के छिलके, बगीचे की पत्तियाँ), नीले डिब्बे में सूखा रीसायकल कचरा (कागज, गत्ता, कांच, धातु, प्लास्टिक) और लाल डिब्बे में सैनिटरी व घरेलू खतरनाक कचरा।\n\nस्वच्छ जैविक कचरे को OrganicConnect के माध्यम से खाद या बायोगैस के लिए पंजीकृत किया जा सकता है।',
          isPublished: true,
          sortOrder: 2,
        },
        {
          slug: 'recycling',
          topic: 'Recycling',
          titleEn: 'Preparing Dry Recyclables for Maximum Recovery',
          titleHi: 'अधिकतम पुनर्प्राप्ति के लिए सूखे कचरे को तैयार करना',
          summaryEn:
            'Rinsing containers, flattening cartons, and keeping paper dry increases material recovery value for authorised recyclers.',
          summaryHi:
            'डिब्बों को धोकर सुखाना और गत्ते को चपटा करना अधिकृत रीसायकलरों के लिए सामग्री की गुणवत्ता बढ़ाता है।',
          bodyEn:
            'Dry waste loses recovery potential the moment it gets soaked by food oil or rainwater. Rinse milk pouches and bottles lightly, flatten corrugated boxes, and store paper waste separately from mixed garbage. Report chronic uncollected dry waste dumps using WasteWatch.',
          bodyHi:
            'खाद्य तेल या बारिश के पानी से भीगने पर सूखे कचरे का मूल्य समाप्त हो जाता है। दूध की थैलियों और बोतलों को हल्का धोकर सुखाएं, गत्ते को चपटा करें और कागज को अलग रखें। खुले में कचरा जमा होने पर WasteWatch पर सूचित करें।',
          isPublished: true,
          sortOrder: 3,
        },
        {
          slug: 'composting',
          topic: 'Composting',
          titleEn: 'Turning Organic & Garden Waste into Nutrient Compost',
          titleHi: 'जैविक और उद्यान कचरे से पोषक खाद बनाना',
          summaryEn:
            'Aerobic composting balances green nitrogen-rich scraps with brown carbon leaves to produce odour-free soil conditioner.',
          summaryHi:
            'एरोबिक कम्पोस्टिंग हरे और सूखे जैविक पदार्थों को संतुलित कर गंध-रहित उपजाऊ खाद तैयार करती है।',
          bodyEn:
            'Successful composting requires balancing moist green matter (vegetable peels, fruit waste) with dry brown matter (dried leaves, shredded cardboard, sawdust) and regular aeration. Markets, canteens, and community gardens with surplus biodegradable waste can register bulk quantities on OrganicConnect.',
          bodyHi:
            'सफल कम्पोस्टिंग के लिए नम हरे कचरे (सब्जी-फल के छिलके) और सूखे भूरे कचरे (सूखी पत्तियां, बुरादा) का सही संतुलन तथा हवा का संचार आवश्यक है। बड़ी मात्रा में जैविक कचरा OrganicConnect पर पंजीकृत किया जा सकता है।',
          isPublished: true,
          sortOrder: 4,
        },
        {
          slug: 'biogas',
          topic: 'Biogas',
          titleEn: 'Circular Energy from Food & Animal Organic Waste',
          titleHi: 'खाद्य और पशु अपशिष्ट से स्वच्छ बायोगैस ऊर्जा',
          summaryEn:
            'Anaerobic digesters convert suitable cow dung and food waste into clean cooking gas and nutrient-rich bio-slurry.',
          summaryHi:
            'एनारोबिक डाइजेस्टर उपयुक्त गोबर और खाद्य अपशिष्ट को स्वच्छ खाना पकाने की गैस और जैविक घोल में बदलते हैं।',
          bodyEn:
            'Dairy farms, gaushalas, and large kitchens generate continuous streams of methane-rich organic matter. Instead of letting cow dung clog drains or decay in open heaps, AnimalWaste Connect helps verify suitable quantities and connect them with authorised biogas plants and composting units.',
          bodyHi:
            'डेयरी फार्म, गौशालाएं और बड़े रसोईघर निरंतर जैविक अपशिष्ट उत्पन्न करते हैं। गोबर को नालियों में बहाने के बजाय AnimalWaste Connect के माध्यम से सत्यापित बायोगैस संयंत्रों और खाद इकाइयों से जोड़ा जा सकता है।',
          isPublished: true,
          sortOrder: 5,
        },
        {
          slug: 'plastic-reduction',
          topic: 'Plastic Reduction',
          titleEn: 'Reducing Single-Use Plastics in Neighbourhood Markets',
          titleHi: 'स्थानीय बाजारों में सिंगल-यूज़ प्लास्टिक को कम करना',
          summaryEn:
            'Thin single-use bags block stormwater drains and persist in soil for decades. Practical swaps eliminate waste at the source.',
          summaryHi:
            'पतली प्लास्टिक की थैलियाँ नालियों को जाम करती हैं और मिट्टी में दशकों तक बनी रहती हैं। व्यावहारिक विकल्प अपनाकर कचरे को स्रोत पर ही कम करें।',
          bodyEn:
            'Carry reusable cloth or jute bags for groceries, use steel containers for takeaway food, and avoid disposable plastic cutlery at community gatherings. When plastic litter accumulates in public parks or roadside drains, submit geo-tagged photos through WasteWatch.',
          bodyHi:
            'किराने के लिए कपड़े या जूट का थैला साथ रखें, भोजन पैकिंग के लिए स्टील के डिब्बों का उपयोग करें और सामुदायिक आयोजनों में डिस्पोजेबल प्लास्टिक से बचें। सार्वजनिक स्थानों पर प्लास्टिक जमाव की सूचना WasteWatch पर दें।',
          isPublished: true,
          sortOrder: 6,
        },
        {
          slug: 'drainage-sanitation',
          topic: 'Drainage & Sanitation',
          titleEn: 'Keeping Stormwater Drains Free from Solid Debris',
          titleHi: 'वर्षा जल नालियों को ठोस कचरे और अवरोधों से मुक्त रखना',
          summaryEn:
            'Most urban waterlogging begins with plastic, silt, and construction debris dumped into open drains.',
          summaryHi:
            'शहरी जलभराव की अधिकांश समस्याएं नालियों में प्लास्टिक, गाद और मलबा फेंकने से शुरू होती हैं।',
          bodyEn:
            'Never sweep street litter, cooking grease, or construction rubble into stormwater grates. Before monsoon months, communities should inspect drain covers and report blocked culverts, sewage overflow, or damaged chambers via DrainCare.',
          bodyHi:
            'सड़क का कचरा, रसोई का तेल या निर्माण मलबा नालियों में न डालें। मानसून से पहले नालियों की जाली की जांच करें और अवरुद्ध नालियों या सीवेज ओवरफ्लो की रिपोर्ट DrainCare पर करें।',
          isPublished: true,
          sortOrder: 7,
        },
        {
          slug: 'community-cleanliness',
          topic: 'Community Cleanliness',
          titleEn: 'Civic Stewardship & Shared Responsibility',
          titleHi: 'सामुदायिक स्वच्छता और साझा नागरिक जिम्मेदारी',
          summaryEn:
            'Clean neighbourhoods thrive when residents report problems accurately, avoid littering, and participate in local green drives.',
          summaryHi:
            'स्वच्छ मोहल्ले तभी बनते हैं जब नागरिक समस्याओं की सटीक रिपोर्ट करें, गंदगी न फैलाएं और स्थानीय स्वच्छता अभियानों में सहयोग करें।',
          bodyEn:
            'PUBLIC SETU bridges citizen observations with structured review and authorised processing networks. Providing accurate locality details, clear photos, and constructive feedback helps review teams prioritise verified issues fairly.',
          bodyHi:
            'PUBLIC SETU नागरिकों के अवलोकन को व्यवस्थित समीक्षा और अधिकृत प्रसंस्करण नेटवर्क से जोड़ता है। सटीक स्थान विवरण, स्पष्ट फोटो और रचनात्मक सुझाव समीक्षा टीमों को निष्पक्ष प्राथमिकता तय करने में मदद करते हैं।',
          isPublished: true,
          sortOrder: 8,
        },
      ]);
    }

    // 4. Initial published public announcement (portal notice, no fake complaint data)
    const [{ value: annCount }] = await db.select({ value: count() }).from(announcements);
    if (Number(annCount) === 0) {
      await db.insert(announcements).values([
        {
          titleEn: 'PUBLIC SETU Portal Operational Notice & Privacy Commitment',
          titleHi: 'PUBLIC SETU पोर्टल संचालन सूचना और गोपनीयता प्रतिबद्धता',
          summaryEn:
            'Citizens can submit civic reports across five dedicated services without creating an account. All uploaded documents remain strictly private to authorised review staff.',
          summaryHi:
            'नागरिक बिना किसी लॉगिन के पांच समर्पित सेवाओं के माध्यम से अपनी शिकायतें और अपशिष्ट अनुरोध दर्ज कर सकते हैं। सभी संलग्न दस्तावेज केवल अधिकृत समीक्षा टीम के लिए सुरक्षित रहते हैं।',
          bodyEn:
            'PUBLIC SETU connects citizens with civic review desks and verified waste-processing partners. Citizens receive a non-predictable acknowledgement number and downloadable PDF receipt upon every confirmed submission. Please note that PUBLIC SETU is an independent coordination platform and not an emergency-response hotline.',
          bodyHi:
            'PUBLIC SETU नागरिकों को नागरिक समीक्षा डेस्क और सत्यापित अपशिष्ट प्रसंस्करण भागीदारों से जोड़ता है। प्रत्येक सफल सबमिशन पर नागरिकों को एक विशिष्ट पावती संख्या और डाउनलोड करने योग्य PDF रसीद प्राप्त होती है। कृपया ध्यान दें कि यह एक स्वतंत्र समन्वय मंच है और आपातकालीन सेवा नहीं है।',
          category: 'service_update',
          isPublished: true,
          publishedAt: new Date(),
        },
      ]);
    }

    // 5. Verified sample environmental facility directory entry (not fake citizen data)
    const [{ value: partnerCount }] = await db.select({ value: count() }).from(processingPartners);
    if (Number(partnerCount) === 0) {
      await db.insert(processingPartners).values([
        {
          name: 'GreenCycle Municipal Composting Hub (Reference Partner)',
          organisationType: 'composting_unit',
          contactPerson: 'Operations Desk',
          email: 'operations@greencycle-hub.example',
          phone: '+91-11-2300-0101',
          address: 'Sector 14 Eco-Park Processing Yard',
          city: 'New Delhi',
          latitude: 28.6139,
          longitude: 77.209,
          servicesSupported: 'organic_connect',
          isVerified: true,
          isActive: true,
        },
        {
          name: 'GobarUrja Bio-Methanation Cooperative (Reference Partner)',
          organisationType: 'biogas_plant',
          contactPerson: 'Plant Coordinator',
          email: 'intake@gobarurja-coop.example',
          phone: '+91-11-2300-0202',
          address: 'Rural Ring Road Biogas Facility',
          city: 'Jaipur',
          latitude: 26.9124,
          longitude: 75.7873,
          servicesSupported: 'animal_waste_connect',
          isVerified: true,
          isActive: true,
        },
      ]);
    }

    seededOnce = true;
  } catch (err) {
    console.error('Lazy reference data initialization skipped or failed:', err);
  }
}
