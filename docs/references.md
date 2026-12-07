# แหล่งอ้างอิงและเครดิต

รวมแหล่งที่มาของข้อเท็จจริง แนวคิด เครื่องมือ และโค้ดที่ใช้ในชุดอบรมนี้ ขอขอบคุณเจ้าของผลงานทุกท่าน
ลิงก์ตรวจสอบล่าสุดเมื่อ ธ.ค. 2569 · ถ้าแก้ข้อเท็จจริงในเอกสาร ให้แก้ที่นี่ด้วย

---

## 1. เหตุการณ์จริง ([docs/01](01-threats-hospital.md))

| เหตุการณ์ | แหล่งอ้างอิง |
|---|---|
| Ransomware โรงพยาบาลสระบุรี (5 ก.ย. 2563) | Bangkok Post, [Ransomware attack on Saraburi hospital](https://www.bangkokpost.com/thailand/general/1982423/ransomware-attack-on-saraburi-hospital) · The Nation, [11 ก.ย. 2563](https://www.nationthailand.com/news/30394374) |
| ประกาศขายข้อมูลผู้ป่วยที่อ้างว่า 16 ล้านรายการ (ก.ย. 2564) สธ. ตรวจแล้วพบว่ามาจาก รพ.เพชรบูรณ์ ราว 10,095 ราย | The Nation, [nationthailand.com/life/40005839](https://www.nationthailand.com/life/40005839) · Bangkok Post, [Hacked hospital patients' data "not important"](https://www.bangkokpost.com/thailand/general/2177887/hacked-hospital-patients-data-not-important) |
| เหตุ "9Near" อ้างว่ามีข้อมูลคนไทย 55 ล้านคน (มี.ค.–เม.ย. 2566) | Bangkok Post, [Sergeant who hacked data of 55 million Thais caught](https://www.bangkokpost.com/thailand/general/2545164/sergeant-who-hacked-data-of-55-million-thais-caught) · Infosecurity Magazine, [Thai court blocks 9near.org](https://www.infosecurity-magazine.com/news/thai-court-blocks-9nearorg/) |
| Change Healthcare (ก.พ. 2567) เข้าทาง Citrix ที่ไม่มี MFA | คำให้การของ CEO UnitedHealth Group ต่อสภาคองเกรส 1 พ.ค. 2567 ([PDF](https://docs.house.gov/meetings/IF/IF02/20240501/117242/HHRG-118-IF02-Wstate-WittyS-20240501-U5.pdf)) · TechCrunch, [UHG: compromised credentials, no MFA](https://techcrunch.com/2024/04/30/uhg-change-healthcare-ransomware-compromised-credentials-mfa) |
| Synnovis ลอนดอน (มิ.ย. 2567) | NHS England, [Synnovis ransomware cyber attack](https://www.england.nhs.uk/london/synnovis-ransomware-cyber-attack/) · [อัปเดตผลกระทบทางคลินิก 25 ก.ค. 2567](https://www.england.nhs.uk/london/2024/07/25/update-on-cyber-incident-clinical-impact-in-south-east-london-thursday-25-july/) |

## 2. กฎหมาย

ใช้ใน [docs/02](02-ai-security-basics.md) (PDPA, การส่งข้อมูลให้ AI) และ [docs/06](06-cicd-2fa-rbac.md) (audit log, access control ตามประกาศมาตรการรักษาความมั่นคงปลอดภัยฯ ข้อ 4(6))

- **พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562** (ราชกิจจานุเบกษา เล่ม 136 ตอน 69 ก) · [ฉบับภาษาไทยจาก สคส.](https://www.pdpc.or.th/wp-content/uploads/2023/12/1_Personal-Data-Protection-2562.pdf) · [ฉบับแปลภาษาอังกฤษ](https://www.pdpc.or.th/wp-content/uploads/2023/12/2_Personal-Data-Protection-Act-2019.pdf)
  - มาตรา 26 ข้อมูลสุขภาพเป็นข้อมูลอ่อนไหว · มาตรา 37(4) แจ้งเหตุละเมิดภายใน 72 ชั่วโมงเท่าที่จะทำได้
  - มาตรา 83 โทษปรับทางปกครองไม่เกิน 3 ล้านบาท (รวมกรณีไม่แจ้งเหตุตามมาตรา 37) · มาตรา 84 ไม่เกิน 5 ล้านบาท (กรณีฝ่าฝืนเรื่องข้อมูลอ่อนไหว)
- **การบังคับใช้เต็มรูปแบบ 1 มิ.ย. 2565** — พระราชกฤษฎีกากำหนดหน่วยงานและกิจการที่ผู้ควบคุมข้อมูลส่วนบุคคลไม่อยู่ภายใต้บังคับแห่ง พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 พ.ศ. 2563 (เล่ม 137 ตอนที่ 37 ก, 21 พ.ค. 2563) และ (ฉบับที่ 2) พ.ศ. 2564 (เล่ม 138 ตอนที่ 32 ก, 8 พ.ค. 2564) ขยายการยกเว้นถึง 31 พ.ค. 2565 · สรุปโดย [iLaw](https://www.ilaw.or.th/articles/4635)

### ประกาศคณะกรรมการคุ้มครองข้อมูลส่วนบุคคลที่เกี่ยวข้อง

| ประกาศ | ราชกิจจานุเบกษา | ใช้ในเรื่อง | ลิงก์ |
|---|---|---|---|
| เรื่อง หลักเกณฑ์และวิธีการในการแจ้งเหตุการละเมิดข้อมูลส่วนบุคคล พ.ศ. 2565 | เล่ม 139 ตอนพิเศษ 292 ง หน้า 7–12, 15 ธ.ค. 2565 | แจ้งเหตุใน 72 ชม. นับแต่ทราบเหตุ, เนื้อหาหนังสือแจ้ง (ข้อ 6), แจ้งช้าไม่เกิน 15 วัน (ข้อ 7), ผู้ประมวลผลต้องแจ้งผู้ควบคุมใน 72 ชม. (ข้อ 8) | [pdpc.or.th/2405](https://www.pdpc.or.th/2405/) · [PDF](https://www.pdpc.or.th/wp-content/uploads/2023/12/announce-15122565.pdf) |
| เรื่อง มาตรการรักษาความมั่นคงปลอดภัยของผู้ควบคุมข้อมูลส่วนบุคคล พ.ศ. 2565 | เล่ม 139 ตอนพิเศษ 140 ง หน้า 28–31, 20 มิ.ย. 2565 | ข้อ 4(6) access control + least privilege, บริหารบัญชีผู้ใช้, audit trail · ข้อ 4(7) สร้างความตระหนัก · ข้อ 6 สัญญากับผู้ประมวลผล | [pdpc.or.th/2971](https://www.pdpc.or.th/2971/) · [PDF](https://www.pdpc.or.th/wp-content/uploads/2024/01/announcement-pdpc-05.pdf) |
| เรื่อง หลักเกณฑ์การพิจารณาออกคำสั่งลงโทษปรับทางปกครองของคณะกรรมการผู้เชี่ยวชาญ พ.ศ. 2568 (ยกเลิกฉบับ พ.ศ. 2565 และฉบับที่ 2 พ.ศ. 2567) | เล่ม 142 ตอนพิเศษ 173 ง หน้า 10–15, 23 เม.ย. 2568 | การพิจารณาโทษปรับทางปกครองตามมาตรา 82–90 | [pdpc.or.th/11880](https://www.pdpc.or.th/11880/) |
| เรื่อง หลักเกณฑ์การให้ความคุ้มครองข้อมูลส่วนบุคคลที่ส่งหรือโอนไปยังต่างประเทศตามมาตรา 28 แห่ง พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 พ.ศ. 2566 | เล่ม 140 ตอนพิเศษ 323 ง หน้า 33, 25 ธ.ค. 2566 (มีผล 90 วันหลังประกาศ) | ส่งข้อมูลไปต่างประเทศ, นิยาม cloud service provider | [pdpc.or.th/2500](https://www.pdpc.or.th/2500/) · [ฉบับแปลอังกฤษ](https://www.pdpc.or.th/10872/) |
| เรื่อง หลักเกณฑ์การให้ความคุ้มครองข้อมูลส่วนบุคคลที่ส่งหรือโอนไปยังต่างประเทศตามมาตรา 29 แห่ง พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 พ.ศ. 2566 | เล่ม 140 ตอนพิเศษ 323 ง หน้า 36, 25 ธ.ค. 2566 (มีผล 90 วันหลังประกาศ) | binding corporate rules, มาตรการคุ้มครองที่เหมาะสม (ข้อสัญญามาตรฐาน) | [pdpc.or.th/2507](https://www.pdpc.or.th/2507/) · [ฉบับแปลอังกฤษ](https://www.pdpc.or.th/10539/) |

รายการประกาศทั้งหมดของคณะกรรมการ: [pdpc.or.th — ประกาศคณะกรรมการ](https://www.pdpc.or.th/category/pdpc-law/announce/announcement-pdpc/)

### กฎหมายสุขภาพ

- **พ.ร.บ.สุขภาพแห่งชาติ พ.ศ. 2550** มาตรา 7 (ราชกิจจานุเบกษา เล่ม 124 ตอน 16 ก) · [ฉบับแปลภาษาอังกฤษจาก สช.](https://en.nationalhealth.or.th/wp-content/uploads/2017/10/nationalhealth_act_en.pdf) · [ฉบับภาษาไทย (สำเนาจากมหาวิทยาลัยมหิดล)](https://sp.mahidol.ac.th/pdf/law/health-50.pdf)

## 3. มาตรฐานและกรอบความเสี่ยง

- **OWASP Top 10:2025** — OWASP Foundation, [top10.owasp.org/2025](https://top10.owasp.org/2025) · [บทนำ (หมวดใหม่และการรวมหมวด)](https://top10.owasp.org/2025/0x00_2025-Introduction/) · CC BY-SA 4.0
- **OWASP Top 10 for LLM Applications 2025** — OWASP GenAI Security Project, [genai.owasp.org/llm-top-10](https://genai.owasp.org/llm-top-10/) · CC BY-SA 4.0
- **OWASP Cheat Sheet Series** — [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/)
- **ci-standards v2** (มาตรฐาน CI/CD ที่ `examples/ci` ใช้ และคัดลอก `security-scan.sh`, `.security-scan.conf` มาโดยไม่แก้) — [github.com/nuttkku/ci-standards](https://github.com/nuttkku/ci-standards)
- **MFA-example-coding** (ระบบ login 2FA เต็มรูปแบบที่ใช้สาธิต) — [github.com/nuttkku/MFA-example-coding](https://github.com/nuttkku/MFA-example-coding)

### Post-Quantum Cryptography ([docs/07](07-qa-wrapup.md))

- **NIST FIPS 203 / 204 / 205** (ML-KEM, ML-DSA, SLH-DSA, ส.ค. 2567) — [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) · [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final) · [NIST PQC project](https://csrc.nist.gov/projects/post-quantum-cryptography)
- **NIST IR 8547 Transition to Post-Quantum Cryptography Standards** (ฉบับสมบูรณ์ ต.ค. 2569: deprecated หลัง 2030, ห้ามใช้หลัง 2035, ไม่คาดว่าต้องเลิกใช้ symmetric) — [csrc.nist.gov/pubs/ir/8547/final](https://csrc.nist.gov/pubs/ir/8547/final)
- **OpenSSL 3.5** (ค่าเริ่มต้น TLS keyshare `X25519MLKEM768`) — [release notes](https://openssl-library.org/news/openssl-3.5-notes/) · **OpenSSH 10.0** (ค่าเริ่มต้น `mlkem768x25519-sha256`) — [openssh.org/pq.html](https://www.openssh.org/pq.html)
- **สกมช. (ร่าง) กรอบการเตรียมความพร้อมสู่ความปลอดภัยเชิงควอนตัม พ.ศ. 2569–2578** — จากข่าว [กรุงเทพธุรกิจ](https://www.bangkokbiznews.com/tech/ai/1259100) ยังไม่พบเอกสารบนเว็บ [สกมช.](https://www.ncsa.or.th/) ตรวจสถานะล่าสุดก่อนอ้างอิง

## 4. แนวคิดและคำศัพท์ที่ยืมมา (ให้เครดิตผู้ตั้ง)

| คำ / แนวคิด | ใช้ที่ | ที่มา |
|---|---|---|
| **Lethal trifecta** (ข้อมูลลับ + เนื้อหาที่ไม่น่าไว้ใจ + ส่งข้อมูลออกได้) | [labs/prompt-injection](../labs/prompt-injection/README.md) | Simon Willison, [The lethal trifecta for AI agents](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) (16 มิ.ย. 2568) |
| **Slopsquatting** (ชื่อ package ที่ AI แต่งขึ้นแล้วมีคนไปจดชื่อนั้น) | [docs/05](05-guardrails.md) | ตั้งชื่อโดย Seth Larson (Python Software Foundation) · [Socket glossary](https://socket.dev/glossary/slopsquatting) · [IEEE Spectrum](https://spectrum.ieee.org/ai-cyberattacks-llm-slop-squatting) · งานวิจัย Spracklen et al., [We Have a Package for You!](https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen) (USENIX Security 2025) |
| **Characterization test** | [docs/07](07-qa-wrapup.md) | Michael Feathers, *Working Effectively with Legacy Code* (2004) · [บทความของผู้เขียน](https://michaelfeathers.silvrback.com/characterization-testing) |
| **Expand / contract** (parallel change) สำหรับ DB migration | [docs/05](05-guardrails.md), [examples/ci](../examples/ci/README.md) | Danilo Sato, [ParallelChange](https://martinfowler.com/bliki/ParallelChange.html) บน martinfowler.com (2557) |
| Checksum เลขบัตรประชาชนไทย 13 หลัก (mod 11) | hooks ใน `examples/claude-code`, `labs/claude-code-lab`, `labs/ci-practice` | [python-stdnum: th/pin.py](https://arthurdejong.org/git/python-stdnum/tree/stdnum/th/pin.py) · [Wikipedia: Thai identity card](https://en.wikipedia.org/wiki/Thai_identity_card) |

## 5. เครื่องมือที่ใช้ใน workshop

| เครื่องมือ | ผู้พัฒนา | ลิงก์ |
|---|---|---|
| Claude Code, Skills, Hooks, Subagents | Anthropic | [code.claude.com/docs](https://code.claude.com/docs) |
| Model Context Protocol (MCP) | Anthropic และชุมชน | [modelcontextprotocol.io](https://modelcontextprotocol.io/) · `@modelcontextprotocol/server-postgres` ([archived](https://github.com/modelcontextprotocol/servers-archived)) |
| Snyk Open Source / Snyk Code | Snyk | [snyk.io](https://snyk.io/) |
| OWASP ZAP (Zed Attack Proxy) | ZAP by Checkmarx (เดิมเป็นโปรเจกต์ OWASP) | [zaproxy.org](https://www.zaproxy.org/) |
| Nessus Essentials | Tenable | [tenable.com/products/nessus](https://www.tenable.com/products/nessus) |
| Trivy | Aqua Security | [github.com/aquasecurity/trivy](https://github.com/aquasecurity/trivy) |
| Semgrep | Semgrep, Inc. | [semgrep.dev](https://semgrep.dev/) |
| gitleaks (และ gitleaks-action) | Zachary Rice และผู้ร่วมพัฒนา | [github.com/gitleaks/gitleaks](https://github.com/gitleaks/gitleaks) · คำสั่ง `git`/`dir` แทน `detect` ตั้งแต่ v8.19.0 ดู README |
| actionlint | rhysd | [github.com/rhysd/actionlint](https://github.com/rhysd/actionlint) |
| GitHub Actions, Rulesets, Environments, Dependabot | GitHub | [Rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) · [Deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) (เงื่อนไข plan ของ repo private) |
| Docker / Docker Compose, Node.js (`node:sqlite`, `node:test`) | Docker, Inc. · OpenJS Foundation | [docs.docker.com](https://docs.docker.com/) · [nodejs.org](https://nodejs.org/) |
| Mermaid (diagram ในเอกสาร) | Mermaid | [mermaid.js.org](https://mermaid.js.org/) |

## 6. Library ในโค้ดตัวอย่าง (open source)

| Library | เวอร์ชัน | License | ใช้ใน |
|---|---|---|---|
| [express](https://github.com/expressjs/express) | 5.3.0 / 4.17.1 | MIT | `examples/auth-2fa-rbac` / `labs/vuln-app` |
| [express-session](https://github.com/expressjs/session) | 1.19.0 | MIT | `examples/auth-2fa-rbac` |
| [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) | 8.7.5 | MIT | `examples/auth-2fa-rbac` |
| [bcryptjs](https://github.com/dcodeIO/bcrypt.js) | 3.0.3 | BSD-3-Clause | `examples/auth-2fa-rbac` |
| [otplib](https://github.com/yeojz/otplib) | 12.0.1 | MIT | `examples/auth-2fa-rbac` |
| [qrcode](https://github.com/soldair/node-qrcode) | 1.5.4 | MIT | `examples/auth-2fa-rbac` |
| [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) | 8.5.1 (เวอร์ชันเก่าที่มีช่องโหว่ โดยเจตนา) | MIT | `labs/vuln-app` |
| [lodash](https://github.com/lodash/lodash) | 4.17.15 (เวอร์ชันเก่าที่มีช่องโหว่ โดยเจตนา) | MIT | `labs/vuln-app` |
| [axios](https://github.com/axios/axios) | 0.21.0 (เวอร์ชันเก่าที่มีช่องโหว่ โดยเจตนา) | MIT | `labs/vuln-app` |

## 7. ข้อมูลในชุดอบรม

- ข้อมูลผู้ป่วย ชื่อ HN เลขบัตร และ secret ทั้งหมดใน repo นี้เป็น **ข้อมูลสมมติ** สร้างขึ้นเพื่อการอบรม ไม่ได้มาจากระบบจริงของหน่วยงานใด
- เลขบัตรทดสอบ `1101700230708` สร้างให้ checksum ถูกเท่านั้น ไม่ใช่ของบุคคลจริง

---

[← 16:00 Q&A + สรุป](07-qa-wrapup.md) · [📚 สารบัญ](../README.md)
