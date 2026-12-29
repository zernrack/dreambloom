"use client";

import { useEffect } from "react";
import { useLanguage } from "@/lib/i18n/client";
import { SiteHeader } from "./site-header";
import { TrustLinks, type Topic } from "./trust-links";
import { SupportContact } from "./support";
import styles from "@/features/ownership/owner.module.css";

const copy = {
  en: {
    support: [
      "Garden help",
      [
        [
          "Lost your garden?",
          "Use your latest private recovery code for one garden. If you verified your email, you can also recover gardens linked to that address. Save the new code after recovery. Without a session, a code or a linked verified email, we may be unable to restore access.",
        ],
        [
          "Can’t open a flower?",
          "Only the owner can read it, starting at midnight on New Year’s Day in the garden’s chosen time zone. Check the date in My Gardens. You can read it again later.",
        ],
        [
          "Report abuse or spam",
          "Tell us which screen you were on and what went wrong. For an abusive garden name or welcome note, describe the public issue. For a private flower, start with the type of concern. We don’t automatically attach the note or sender.",
        ],
        [
          "Ask about your data or request deletion",
          "Tell us what you want to access, correct or delete. We’ll need to verify your authority before disclosing or removing private data. Sending a request doesn’t delete a garden.",
        ],
      ],
    ],
    privacy: [
      "Privacy policy",
      [
        [
          "Who can visit",
          "Anyone with the unlisted link can explore and forward it. They can see the garden name, welcome note, Keeper, schedule and flower placements. Keep personal details out of these public fields.",
        ],
        [
          "Owners and visitors",
          "We require an owner email for verification and recovery. Verification is optional. Visitors can plant without an account or email. Anonymous planting saves no sender name. Avoid identifying details in the note itself if you want to stay anonymous.",
        ],
        [
          "Private flowers",
          "We store notes and optional signatures in Neon for the life of the garden. Only an authorized owner can open them in Dearbloom, starting at midnight on New Year’s Day in the garden’s time zone. Reading a note doesn’t erase it.",
        ],
        [
          "How owners can share your note",
          "After the reveal, the owner can save or share one flower as a PNG or selected flowers together as an animated GIF. This includes notes planted before story sharing was available. If you sign, your name appears with your words. Unsigned notes show “Anonymous”. Details in the message can still identify you.",
        ],
        [
          "Who can see a shared story",
          "Stories are created on the owner’s device. Dearbloom never posts them automatically. If the owner shares a story publicly, anyone may see or copy it. Dearbloom can’t recall shared copies. Please ask the sender before sharing a signed note.",
        ],
        [
          "Security and email",
          "Cloudflare handles traffic and Turnstile checks. We use security cookies, protected code and session records, and pseudonymous request limits to prevent abuse. Owner sessions normally last 30 days unless revoked. Resend processes email addresses and code delivery.",
        ],
        [
          "Your device and your choices",
          "Volume settings stay in this browser. Garden invitation and celebration cards are created on your device and may show the garden name, count, date and public link. They exclude letters and signatures. People may keep shared copies and platforms may cache previews.",
        ],
        [
          "Privacy requests",
          "Contact us to ask about access, correction or deletion. We verify authority before taking action. We use support emails to handle requests. Provider logs and backups may outlast active records.",
        ],
      ],
    ],
    terms: [
      "Terms of use",
      [
        [
          "Share with care",
          "Plant only words you have permission to share. Respect other people’s privacy. Don’t harass, impersonate, spam, automate submissions or try to access someone else’s garden controls or messages.",
        ],
        [
          "Look after your garden",
          "Keep your recovery code private and share only the invitation link. Anyone who receives the link can visit. Email verification is optional. Without a valid session or recovery method, you may lose access.",
        ],
        [
          "Planting and opening",
          "A garden accepts up to 200 flowers until its scheduled New Year. A full or closed garden can still be visited. Only its authorized owner can open letters once the date arrives. Service interruptions may delay access.",
        ],
        [
          "Need help?",
          "Report abuse or request help with your data below. A report starts a review when received. It does not automatically remove content.",
        ],
      ],
    ],
  },
  fil: {
    support: [
      "Tulong sa hardin",
      [
        [
          "Hindi makabalik sa hardin?",
          "Gamitin ang pinakabagong pribadong recovery code para sa isang hardin. Kung napatunayan mo na ang email mo, magagamit mo rin ito sa mga harding nakaugnay rito. Itabi ang bagong code. Kung wala ka nang session, code o nakaugnay na beripikadong email, maaaring hindi na maibalik ang access mo.",
        ],
        [
          "Hindi mabuksan ang bulaklak?",
          "Ang may-ari lang ang makakabasa nito mula hatinggabi ng Bagong Taon sa time zone ng hardin. Tingnan ang petsa sa Mga Hardin Ko. Puwede mo itong basahin muli.",
        ],
        [
          "Mag-ulat ng pang-aabuso o spam",
          "Sabihin kung saang bahagi ng app nangyari ang problema. Ilarawan ang nakasasakit na pangalan o pagbati. Para sa pribadong bulaklak, uri lang muna ng problema ang banggitin. Hindi awtomatikong isasama ang sulat o pangalan ng nagpadala.",
        ],
        [
          "Magtanong o humiling ng pagbura",
          "Sabihin kung anong datos ang nais mong makita, itama o ipabura. Kailangan naming tiyaking may pahintulot ka bago magbigay o magbura ng pribadong datos. Hindi awtomatikong mabubura ang hardin sa pagpapadala ng kahilingan.",
        ],
      ],
    ],
    privacy: [
      "Patakaran sa pagkapribado",
      [
        [
          "Sino ang makakabisita",
          "Sinumang may link ay maaaring bumisita at magpasa nito sa iba. Makikita nila ang pangalan ng hardin, pagbati, tagapag-alaga, iskedyul at mga tanim. Iwasang maglagay ng personal na detalye rito.",
        ],
        [
          "Mga may-ari at bisita",
          "Kailangan ang email ng may-ari para sa pagpapatunay at pagbawi ng access. Opsyonal ang pagpapatunay. Hindi kailangan ng bisita ng account o email. Kung walang lagda ang pinili, walang pangalang itatala. Iwasan ding magpakilala sa sulat kung nais mong manatiling lihim ang iyong pangalan.",
        ],
        [
          "Mga pribadong bulaklak",
          "Nakaimbak sa Neon ang mga liham at lagda habang umiiral ang hardin. Sa Dearbloom, ang awtorisadong may-ari lang ang makapagbubukas ng mga ito mula hatinggabi ng Bagong Taon sa time zone ng hardin. Hindi nabubura ang liham kapag binasa.",
        ],
        [
          "Paano maibabahagi ang liham mo",
          "Pagkatapos ng pagbubukas, maaaring i-save o ibahagi ng may-ari ang isang bulaklak bilang PNG o pagsamahin ang mga napiling bulaklak sa isang animated GIF. Kasama rito ang mga liham na itinanim bago pa nagkaroon ng story. Makikita ang pangalang inilagay mo kung lumagda ka. Kung hindi, “Anonymous” ang lalabas. Maaari ka pa ring makilala sa mga detalye ng liham.",
        ],
        [
          "Sino ang makakakita ng story",
          "Sa device ng may-ari ginagawa ang story. Hindi ito awtomatikong ipinopost ng Dearbloom. Kapag ibinahagi ito sa publiko, kahit sino ay maaaring makakita o kumopya nito. Hindi na mababawi ng Dearbloom ang mga naibahaging kopya. Humingi muna ng pahintulot sa lumagda bago ibahagi ang liham.",
        ],
        [
          "Seguridad at email",
          "Cloudflare ang humahawak sa mga kahilingan at pagsusuri ng Turnstile. Gumagamit kami ng cookies, protektadong tala ng code at session, at mga limitasyong gumagamit ng pamalit na pagkakakilanlan para maiwasan ang pang-aabuso. Karaniwang 30 araw ang session maliban kung binawi. Resend ang nagpoproseso ng email at pagpapadala ng code.",
        ],
        [
          "Sa iyong device",
          "Sa browser na ito lang nakatago ang lakas ng tunog. Ginagawa sa device mo ang mga kard para sa imbitasyon at pagdiriwang. Maaaring makita ang pangalan ng hardin, bilang ng bulaklak, petsa at pampublikong link. Hindi kasama ang mga sulat o lagda. Maaaring manatili ang mga kopya at preview sa iba.",
        ],
        [
          "Mga kahilingan",
          "Sumulat sa amin para makita, maitama o maipabura ang datos. Tinitiyak muna namin ang pahintulot mo. Ginagamit ang email mo para tugunan ang kahilingan. Maaaring manatili ang ilang tala sa mga backup at log ng mga tagapagbigay ng serbisyo.",
        ],
      ],
    ],
    terms: [
      "Mga tuntunin sa paggamit",
      [
        [
          "Magbahagi nang may paggalang",
          "Magtanim lang ng mga salitang may karapatan kang ibahagi. Igalang ang pribadong buhay ng iba. Bawal ang panliligalig, pagpapanggap, spam, awtomatikong pagtatanim at pagpasok nang walang pahintulot sa mga kontrol o sulat ng iba.",
        ],
        [
          "Ingatan ang hardin",
          "Itago ang recovery code. Link ng imbitasyon lang ang ibahagi. Sinumang may link ay makakabisita. Opsyonal ang pagpapatunay ng email. Kung wala nang session o paraan ng pagbawi, maaari kang mawalan ng access.",
        ],
        [
          "Pagtatanim at pagbubukas",
          "Hanggang 200 bulaklak ang matatanggap bago ang Bagong Taon ng hardin. Maaari pa ring bumisita kapag puno o sarado na ang hardin. Awtorisadong may-ari lang ang makakabasa sa takdang oras. Maaaring maantala ang pagbasa kung may aberya sa serbisyo.",
        ],
        [
          "Kailangan ng tulong?",
          "Mag-ulat ng pang-aabuso o humingi ng tulong tungkol sa datos mo sa ibaba. Susuriin ang ulat kapag natanggap. Walang awtomatikong pagbura.",
        ],
      ],
    ],
  },
} as const;

export function TrustPage({ topic }: { topic: Topic }) {
  const { locale, href, t } = useLanguage();
  const [title, sections] = copy[locale][topic];
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = title + " | Dearbloom";
  }, [locale, title]);
  return (
    <main className={styles.sky}>
      <SiteHeader />
      <article
        className={styles.paper + " text-lg leading-relaxed"}
        style={{ width: "min(100%, 40rem)" }}
      >
        <TrustLinks active={topic} />
        <h1 className="mt-5">{title}</h1>
        {sections.map(([heading, body], i) => (
          <section key={heading} className="mt-6">
            <h2 className="mb-2 text-2xl">{heading}</h2>
            <p>{body}</p>
            {topic === "support" && i === 0 && (
              <a
                className="inline-flex min-h-11 items-center font-bold underline"
                href={href("/recover")}
              >
                {t.find}
              </a>
            )}
          </section>
        ))}
        <section className="mt-6 border-t-2 border-dashed pt-5">
          <h2 className="mb-2 text-2xl">
            {locale === "fil" ? "Makipag-ugnayan" : "Contact support"}
          </h2>
          <SupportContact />
        </section>
      </article>
    </main>
  );
}
