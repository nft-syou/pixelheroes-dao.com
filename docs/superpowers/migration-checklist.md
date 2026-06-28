# URL Migration Checklist — Pixel Heroes DAO (WordPress → Astro)

> 凡例: 完全再現☐ = 移植後に目視確認したらチェック / 301 = リダイレクト先

---

## A. グローバルナビ（確定）

| ラベル | 現行URL |
|--------|---------|
| PROJECT | `/category/project/` |
| DAO | `/category/dao/` |
| ROAD MAP | `/road-map/` |
| FAQ | `/faq/` |

> SWELLテーマのカスタムメニューにより設定済み。

---

## B. 静的ページ一覧

| 現行URL | title | description | canonical | og:image | 移植先ファイル | 完全再現☐ | 301 |
|---------|-------|-------------|-----------|----------|---------------|-----------|-----|
| `/` | Pixel Heroes DAO \| One of the largest collectible NFTDAO in Japan | Pixel Heroes が気になっている人は必見。このサイトはPixel Heroes を運営するDAO（分散型自立組織）によって運用されています。実はDAOとしての活動が始まるまでは于洋曲折がありました。このサイトにくればPixel Heroes の情報とともにDAOの運営がどんな感じで運営されているのかがわかります。 | https://www.pixelheroes-dao.com/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/index.astro` | ☐ | — |
| `/dao-work/` | DAO WORK \| Pixel Heroes DAO | 進行中のプロジェクト Pixel Heroes Villans GAME化プロジェクト 『Pixel Heroes』『Pixel Heroes X』『Pixel Crypto Ninja Heros』のNFTを所持している方は自分のヒーロー | https://www.pixelheroes-dao.com/dao-work/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/dao-work.astro` | ☐ | — |
| `/road-map/` | ROAD MAP \| Pixel Heroes DAO | Click to view English page The English page will be the second page. LEVEL2021年11月26日。「Pixel Heroes」誕生。 日本初のジェネレイティブNFTと | https://www.pixelheroes-dao.com/road-map/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/road-map.astro` | ☐ | — |
| `/faq/` | FAQ \| Pixel Heroes DAO | どこで買えますか？ OPENSEAで購入可能です。 Pixel HeroesPixel Heroes XPixel Crypto Ninja Heroes ガバナンス投票って？ こちらをご確認ください。 GAMEで遊べると聞きましたが... | https://www.pixelheroes-dao.com/faq/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/faq.astro` | ☐ | — |
| `/derived-work/` | Derived work-二次創作- \| Pixel Heroes DAO | 二次創作は、どなたでも創作・販売が可能です！売上、利益は一切頂きません。 創作された作品をツイートする際は必ず#pixelheroes_nftのタグ付けお願いします。 もし、運営にgiveaway等に使って良いと言う方は『いくけん』まで連絡 | https://www.pixelheroes-dao.com/derived-work/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/derived-work.astro` | ☐ | — |
| `/ph-link/` | PHリンクのまとめ \| Pixel Heroes DAO | [Discord]https://discord.gg/XHZtEMgWgV [Pixel Heroes OpenSea]https://opensea.io/collection/pixel-heroes-nft [Pixel Heroe | https://www.pixelheroes-dao.com/ph-link/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/ph-link.astro` | ☐ | — |
| `/external-lins/` | External lins \| Pixel Heroes DAO | Pixel Heroes DAOコアメンバーの記事 なりタイさん https://twitter.com/naritai_hojosen/status/1526590278810816513?s=20&t=wrQoWpnzdqriD | https://www.pixelheroes-dao.com/external-lins/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/external-lins.astro` | ☐ | — |
| `/kijiitiran/` | 投稿ページ \| Pixel Heroes DAO | （空欄） | https://www.pixelheroes-dao.com/kijiitiran/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/kijiitiran.astro` | ☐ | — |
| `/sitemap/` | SITEMAP \| Pixel Heroes DAO | （空欄） | https://www.pixelheroes-dao.com/sitemap/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | `src/pages/sitemap.astro` | ☐ | — |
| `/contact/` | contact \| Pixel Heroes DAO | （空欄） | https://www.pixelheroes-dao.com/contact/ | https://www.pixelheroes-dao.com/wp-content/uploads/2022/02/OGP2.png | 削除 | — | `/` |
| `/sample-page/` | （アーカイブなし・移行しない） | — | — | — | 移行しない | — | `/` |

> **注意:** `/kijiitiran/` `/sitemap/` `/contact/` は description が空。`/contact/` は Astro 化しない（削除扱い、`/` に 301）。`/sample-page/` はアーカイブ未取得・移行対象外。

---

## C. Newsポスト一覧（23件）

| 現行URL（/slug/） | title | date | categories | 完全再現☐ |
|------------------|-------|------|-----------|-----------|
| `/pcnh-returns/` | 2023年4月開催決定！ピクチェンリターンズ \| Pixel Heroes DAO | 2023-03-25 | event, info, pcnh | ☐ |
| `/pixel-heroes-game3/` | 【第3回】最強ヒーロー決定戦｜Pixel Heroesゲーム大会 \| Pixel Heroes DAO | 2023-03-03 | event | ☐ |
| `/phxname02/` | 『PHX』ネーミングプロジェクト第二弾 \| Pixel Heroes DAO | 2022-10-04 | dao, event, phx | ☐ |
| `/fin2ndgame/` | 【終了】第2回Pixel Heroes GAME大会 \| Pixel Heroes DAO | 2022-09-24 | dao, event, info | ☐ |
| `/2ndcoremember/` | 第二期コアメンバー活動開始しました。 \| Pixel Heroes DAO | 2022-09-16 | dao, info | ☐ |
| `/game-tournament2nd/` | 第２回Pixel Heroesゲーム大会の開催が決定！ \| Pixel Heroes DAO | 2022-09-09 | dao, event, info | ☐ |
| `/battleheroes/` | 【3分でわかる】Pixel Heroes Game『Battle Heroes』 \| Pixel Heroes DAO | 2022-09-07 | dao, info, phx, phs, pcnh | ☐ |
| `/1st_fanart/` | 第１回Pixel Heroes DAOファンアートコンペ開催！ \| Pixel Heroes DAO | 2022-08-17 | dao, event, info, phx | ☐ |
| `/dao-vote/` | 重要事項決定時に行われるガバナンス投票とは？ \| Pixel Heroes DAO | 2022-08-11 | dao, info | ☐ |
| `/phx-name/` | PHXオリジナル個体ネーミングプロジェクト始動！ \| Pixel Heroes DAO | 2022-07-22 | dao, event, phx, project | ☐ |
| `/phvillains-start/` | Pixel Heroes Villains始動！ \| Pixel Heroes DAO | 2022-07-06 | project, villans | ☐ |
| `/nft-color7-9-10/` | 7/9-10 NFT COLORフィジカルイベントin大阪 \| Pixel Heroes DAO | 2022-07-05 | dao, event, info | ☐ |
| `/pcnh-picturebook/` | Pixel Crypto Ninja Heros 図鑑 -Picture Book- 5,555体一覧 \| Pixel Heroes DAO | 2022-06-23 | project, pcnh | ☐ |
| `/phx-picturebook/` | Pixel Heroes X 図鑑 -Picture Book- 5,555体一覧 \| Pixel Heroes DAO | 2022-06-23 | phx, project | ☐ |
| `/pixel-heroes-picturebook/` | Pixel Heroes 図鑑 -Picture Book- 1,000体一覧 \| Pixel Heroes DAO | 2022-06-16 | phs, project | ☐ |
| `/ph-dao-sticker/` | PH-DAOで使える!?特殊スタンプの紹介 \| Pixel Heroes DAO | 2022-06-12 | dao | ☐ |
| `/roles/` | Pixel Heroes DAOで獲得可能なロールの一覧 \| Pixel Heroes DAO | 2022-05-31 | dao | ☐ |
| `/pcnh-sale-info/` | 【完売】Pixel Crypto Ninja Heroes発売情報 \| Pixel Heroes DAO | 2022-05-17 | info, project, pcnh | ☐ |
| `/2022-1st-dao-mvp/` | 2022年1〜3月DAO-MVPが決定しました \| Pixel Heroes DAO | 2022-04-25 | dao, event, info | ☐ |
| `/phninja/` | What kind of collection is［Pixel Crypto Ninja Heroes］ \| Pixel Heroes DAO | 2022-04-23 | info, project, pcnh | ☐ |
| `/hero-general-election/` | 【Pixel Heroes杯】第１回ヒーロー総選挙が行われました \| Pixel Heroes DAO | 2022-03-13 | event, info | ☐ |
| `/general-election1/` | 第１回【Pixel Heroes 総選挙】開催決定！ \| Pixel Heroes DAO | 2022-03-09 | event, info | ☐ |
| `/kitasin-ehon/` | 『勇者ふじさんと伝説の宝物』きたしん画伯の絵本動画！ \| Pixel Heroes DAO | 2022-03-03 | dao | ☐ |

---

## D. カテゴリアーカイブURL（Task 8.5 生成）

1ページ10件・新しい順・`/page/N/` 形式。

| カテゴリ | 投稿数 | URL一覧 |
|----------|--------|---------|
| dao | 13件 | `/category/dao/`, `/category/dao/page/2/` |
| event | 11件 | `/category/event/`, `/category/event/page/2/` |
| info | 13件 | `/category/info/`, `/category/info/page/2/` |
| project | 7件 | `/category/project/` |
| phx | 5件 | `/category/phx/` |
| pcnh | 5件 | `/category/pcnh/` |
| phs | 2件 | `/category/phs/` |
| villans | 1件 | `/category/villans/` |
