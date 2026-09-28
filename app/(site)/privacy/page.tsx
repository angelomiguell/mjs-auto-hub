import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How MJ's Auto Hub collects, uses and protects the information you send through our website, under the New Zealand Privacy Act 2020.",
};

export default function PrivacyPage() {
  return (
    <div className="wrap legal">
  <h1 className="page-h">How we handle your information</h1>
  <p className="legal-updated">Last updated 29 September 2026</p>

  <p>This policy explains what personal information MJ’s Auto Hub (“we”, “us”) collects through this website, why we collect it, and what you can do about it. We follow the New Zealand Privacy Act 2020.</p>

  <h2>What we collect</h2>
  <p>We only collect what you give us in our forms:</p>
  <ul>
    <li><strong>Test-drive requests:</strong> your name, phone number, the car you’re interested in, your preferred day and time, and any message you add.</li>
    <li><strong>Questions and messages:</strong> your name, your phone number and/or email address, how you’d like us to reply, the topic, the car (if you choose one) and your message.</li>
  </ul>
  <p>You don’t need to give us any information to browse the website.</p>

  <h2>Cookies and visitor statistics</h2>
  <ul>
    <li>We don’t use advertising or tracking cookies, and nothing on this website follows you around the web.</li>
    <li>We use Vercel Web Analytics to see how many people visit and which pages they look at. It doesn’t use cookies and doesn’t store your IP address. It records the page you viewed, the website you came from, your approximate location (country and city), your device type, browser and operating system. To count unique visitors it uses a temporary code made from your request, which is deleted after 24 hours. We only see totals, not individual visitors.</li>
    <li>We count how many times each car’s page is opened, so we know which cars people are interested in. This is a number per car per day. It doesn’t include your name, IP address or anything else that identifies you.</li>
  </ul>

  <h2>What stays on your device</h2>
  <p>Some choices are saved in your own browser (local storage) and never sent to us: the cars you save with the heart button, whether you prefer light or dark mode, and a note that you’ve already viewed a car today so it isn’t counted twice. You can clear these at any time by clearing your browser’s site data.</p>

  <h2>Why we collect it</h2>
  <p>We use your details to reply to you, arrange test drives, and answer questions about cars, finance and trade-ins. We don’t sell your information and we don’t use it for marketing unless you ask us to keep in touch.</p>

  <h2>Who else sees it</h2>
  <ul>
    <li><strong>Finance companies:</strong> only if you ask us to help you apply for finance, and only the details needed for that application.</li>
    <li><strong>The services that run this website:</strong> the site is hosted by Vercel, and form details are stored in an Upstash database. These companies store and process information for us and may do so outside New Zealand, including in Australia and the United States.</li>
    <li><strong>Google:</strong> our location map is provided by Google Maps. When your browser loads the map, Google receives technical information such as your IP address. See <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google’s privacy policy</a>.</li>
    <li>Like most websites, our hosting provider may keep technical logs (such as IP addresses) to run and protect the service.</li>
  </ul>

  <h2>How long we keep it</h2>
  <p>We keep your enquiry for as long as we need it to deal with your request and keep reasonable business records, then we delete it.</p>

  <h2>Keeping it safe</h2>
  <p>Only our staff can see enquiries, through a password-protected admin area. We take reasonable steps to protect your information, but no website can be completely secure.</p>

  <h2>Your rights</h2>
  <p>You can ask to see the personal information we hold about you and ask us to correct it. Contact us using the details below. If you’re not happy with how we’ve handled your information, you can contact the <a href="https://www.privacy.org.nz" target="_blank" rel="noopener">Office of the Privacy Commissioner</a>.</p>

  <h2>Contact us</h2>
  <p>MJ’s Auto Hub, 2 Charann Place, Avondale, Auckland<br />Phone or text: <a href="tel:0225294271">022 529 4271</a><br />Email: <a href="mailto:mjsautonz@gmail.com">mjsautonz@gmail.com</a></p>

  <h2>Changes to this policy</h2>
  <p>If we change how we handle your information, we’ll update this page and the date at the top.</p>
</div>
  );
}
