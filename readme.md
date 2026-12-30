<p align="center">
  <img src="branding/newbanner.gif" alt="yapplusplusbanner" width="400" />
</p>

<p align="center">
  <a href="https://github.com/salami-reborn/yapplusplus/releases">
    <img src="https://img.shields.io/github/v/release/salami-reborn/yapplusplus?label=latest&color=a3cfff&style=flat-square" alt="Latest release" />
  </a>
  <img src="https://img.shields.io/badge/status-actively%20developed-a3cfff?style=flat-square" alt="Actively developed" />
  <img src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-a3cfff?style=flat-square" alt="Platforms: Windows | macOS | Linux" />
  <a href="https://github.com/salami-reborn/yapplusplus/commits/main">
    <img src="https://img.shields.io/github/last-commit/salami-reborn/yapplusplus?color=a3cfff&style=flat-square" alt="Last commit" />
  </a>
</p>

<h1 align="center">😼 Yap++ 😼</h1>

<p align="center">
  The cutest client modification for <a href="https://www.yapin.gg">Yapin'</a>.
</p>
<div align="center">

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](https://choosealicense.com/licenses/mit/) ![GitHub last commit](https://img.shields.io/github/last-commit/salami-reborn/yapplusplus) ![GitHub repo size](https://img.shields.io/github/repo-size/salami-reborn/yapplusplus) ![GitHub top language](https://img.shields.io/github/languages/top/salami-reborn/yapplusplus)

[![Langandlibs](https://skillicons.dev/icons?i=ts,js,electron,windows,linux,androidstudio&perline=6)](https://skillicons.dev)
</div>

> [!WARNING]  
> Yap++ is **NOT** affiliated with Yapin/Yapper. Yap++ is a community-made client-side modification for the Yapin app.

<hr>

Yap++ is an open-source client modification for ~~Yapper~~ Yapin'.

You can contribute code to me via **DM'ing me directly via yapper** or discord. Keep in mind that I usually respond later on Discord. (Don't email me I never check my email)

> [!NOTE]  
> Windows smartscreen will display: "Are you sure you want to run this app?", This is because yap++ is not signed with a 300 dollar certificate. I will plan on signing it with other certificate options to minimize this. If you are on windows 11 25H2 then you can toggle SMART-APP-CONTROL in settings to be able to run yap++ if SAC won't let you.

## Download Yap++ in [Releases](https://github.com/salami-reborn/yapplusplus/releases)

## Contributing

Contributions are always welcome!
Please adhere to this project's `code of conduct`:

* **No** API-calls to anywhere except image-hosting services and yapper's own supabase.
* **No** Contributing raiding/spamming plugins.
* **No** Contributing any plugins that directly break the TOS of yapin'
* **No** Contributing plugins that directly or indirectly have the slightest chance of harming the user's computer.

If you break any of these rules while trying to contribute software to yap++, Then you will be permanently IP-banned from our servers

Please add jsdocs labels when contributing to core files. Examples can be found in core files like app.js,main.js, etc.
This ensures that other contributors will have an easier time writing and reading code :D

## Self- Building
If you want to contribute but first test out your plugin, Then you have to self-build the app.

```bash
  git clone https://github.com/salami-reborn/yapplusplus
  npm install
  npm run dev
```

`npm run dev` loads ONLY your changes, so no updates, auto updates, nothing interferes :D

You can also set `YAPPLUS_LOCAL=1` (or pass `--local`) when launching Electron yourself.

Common bugs & how to fix:
* Can't get other files like my customplugin because I updated:
 * `npm run clean` (make sure yap++ is closed or it wont run)
    
