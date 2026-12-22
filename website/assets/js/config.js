/*
  Sprout Reading website settings. Edit the values below. Nothing else needs to change.

  appStoreUrl   Leave empty while the app is in testing. The site then says "Coming soon".
                When the app is live, paste its App Store link between the quotes,
                for example "https://apps.apple.com/app/id0000000000".
                Every "Get the app" button on the site will point to it.

  webAppUrl     The address of the web version, for example "https://read.sproutreadingai.com".
                Leave empty until it opens. The site then says "opening soon".
                Once set, "Read online" buttons appear across the site.

  plansUrl      The page where a grown-up can see plans and pay. Leave empty until
                accounts and checkout work. While it is empty, no payment link shows.

  supportEmail  The address families should write to. It appears on the Support and
                Privacy pages. Leave empty to hide the email line.

                The intended address is support@sproutreadingai.com. On December 22, 2026
                mail for the domain was still being set up, so the line below is empty and
                the site does not show an address yet. Send a test message to that address.
                When it arrives, paste the address between the quotes.
*/
window.SPROUT_SITE = {
  appStoreUrl: "",
  webAppUrl: "",
  plansUrl: "",
  supportEmail: ""
};
