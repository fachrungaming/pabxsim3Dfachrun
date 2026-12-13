import type { RightPanelTab } from '../types/pbx';

export interface TourStepDef {
  deviceId: string;
  phoneId?: string;
  tab?: RightPanelTab;
  specLine: string;
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
  tipId: string;
  tipEn: string;
}

export const TOUR_STEPS: TourStepDef[] = [
  {
    deviceId: 'sip-trunk',
    tab: 'trunk',
    specLine: 'IP Gateway: 172.24.8.1/30 · DID: 0411-360-5100..5200',
    titleId: 'SIP Trunk Provider (Telkom)',
    titleEn: 'SIP Trunk Provider (Telkom)',
    bodyId:
      'Ini adalah perangkat ONT / Metro-E milik operator Telkom sebagai gerbang sambungan telepon publik berbasis IP (SIP Trunk). Jalur data suara dari jaringan luar masuk ke laboratorium melalui kabel kuning dari perangkat ini menuju Switch Taman Arteri.',
    bodyEn:
      'This Telkom ONT / Metro-E gateway serves as the public IP telephony (SIP Trunk) demarcation point. External voice traffic enters the lab over the yellow uplink patch cord into Switch Taman Arteri.',
    tipId: 'Fungsi utama: Menghubungkan jaringan luar (0411-360-51xx) ke sistem PABX bandara dan menghitung tarif panggilan keluar per detik.',
    tipEn: 'Key role: Bridges public PSTN DID numbers (0411-360-51xx) into the airport PABX and drives per-second trunk billing.',
  },
  {
    deviceId: 'pabx-ex',
    tab: 'wbm',
    specLine: 'WAN: 172.24.8.2/30 · LAN: 172.16.20.11/24 · Rak A Atas',
    titleId: 'PABX Unify Terminal Existing (PABX-EX)',
    titleEn: 'PABX Unify Terminal Existing (PABX-EX)',
    bodyId:
      'Server Unify OpenScape Business X8 paling atas di Rak A. Unit ini berperan sebagai gerbang WAN yang menerima langsung jalur SIP Trunk dari Telkom dan menjembatani jaringan eksisting dengan infrastruktur baru di bandara.',
    bodyEn:
      'The top Unify OpenScape Business X8 chassis in Rack A. It acts as the WAN voice gateway receiving the Telkom SIP Trunk and bridging existing terminal traffic with the core lab network.',
    tipId: 'Pintu rak terbuka otomatis agar Anda dapat melihat modul server X8 dan panel pengkabelan belakangnya.',
    tipEn: 'The rack door opens automatically so you can inspect the X8 server blades and rear structured cabling.',
  },
  {
    deviceId: 'pabx-dc',
    tab: 'wbm',
    specLine: 'LAN: 172.16.10.10/24 · Master Controller & WBM Host · Rak A Tengah',
    titleId: 'PABX Unify Terminal Utama (PABX-DC)',
    titleEn: 'PABX Unify Main Terminal (PABX-DC)',
    bodyId:
      'Otak utama seluruh sistem telepon bandara (Master Controller). Server ini menghosting antarmuka web WBM (https://172.16.10.10), menyimpan database ekstensi, hak akses CoS, Call Group, Pickup Group, dan catatan panggilan.',
    bodyEn:
      'The central brain of the airport telephony system (Master Controller). It hosts the WBM web interface (https://172.16.10.10), extension directory, Class of Service, Call/Pickup Groups, and call logs.',
    tipId: 'Semua IP Phone utama mendaftarkan nomor ekstensinya (1100–4444) ke alamat IP server ini.',
    tipEn: 'All primary airport IP Phones register their extensions (1100–4444) directly to this server IP.',
  },
  {
    deviceId: 'pabx-cab',
    tab: 'wbm',
    specLine: 'LAN: 172.16.20.12/24 · Branch Node & UP0/MDF Bridge · Rak A Bawah',
    titleId: 'PABX Unify Kantor Cabang (PABX-CAB)',
    titleEn: 'PABX Unify Branch Office (PABX-CAB)',
    bodyId:
      'Unit PABX X8 untuk node kantor cabang dan antarmuka telepon non-IP. Perangkat ini melayani ekstensi cabang Tower Airnav (5555) serta menyediakan port analog/digital UP0 menuju frame distribusi MDF.',
    bodyEn:
      'Branch-node Unify X8 serving remote IP units and legacy copper lines. It connects the Tower Airnav extension (5555) and provides UP0/Analog trunk ports wired to the MDF frame.',
    tipId: 'Kabel dari bagian belakang ketiga server PABX naik ke Upper Switch di puncak rak lalu disebar ke rak switch sebelah.',
    tipEn: 'Rear cabling rises from all three PABX servers to the upper aggregation switch and distributes across the overhead tray.',
  },
  {
    deviceId: 'sw-arteri',
    specLine: 'Managed Trunk Switch 24P · Rak B Atas',
    titleId: 'Switch Taman Arteri (Upper Trunk Switch)',
    titleEn: 'Switch Taman Arteri (Upper Trunk Switch)',
    bodyId:
      'Switch distribusi tingkat atas pada Rak B yang menjadi jembatan lintasan SIP Trunk antara Telkom (di dinding kiri) dengan Switch Bandara di bawahnya. Perangkat ini memisahkan jalur trunk provider agar aman dan terukur.',
    bodyEn:
      'Upper aggregation switch in Rack B bridging the Telkom SIP Trunk link into the core Switch Bandara below. It isolates provider trunk traffic along dedicated uplink ports.',
    tipId: 'Jika jalur kabel pada switch ini terputus, panggilan masuk/keluar melalui SIP Trunk tidak dapat terhubung.',
    tipEn: 'Disconnecting this switch breaks the physical path between Telkom SIP Trunk and the PABX cluster.',
  },
  {
    deviceId: 'sw-bandara',
    specLine: 'Core & PoE+ Access Switch 48P · Rak B Tengah',
    titleId: 'Switch Bandara (Core & PoE Access)',
    titleEn: 'Switch Bandara (Core & PoE Access)',
    bodyId:
      'Pusat distribusi jaringan LAN dan daya PoE (Power over Ethernet) 48-port. Switch ini menyatukan ketiga server PABX, ketiga laptop workstation, serta menyuplai data dan listrik sekaligus ke pesawat IP Phone di meja.',
    bodyEn:
      '48-port Core LAN and PoE+ distribution switch. It interconnects all three PABX servers, all three workstation laptops, and delivers both network data and PoE power to desk IP Phones.',
    tipId: 'Tanpa daya dari switch ini, seluruh komunikasi IP antar-server, PC, dan pesawat telepon akan terputus.',
    tipEn: 'Powering off this switch isolates the PABX nodes, workstations, and PoE-powered IP Phones.',
  },
  {
    deviceId: 'sw-cabang',
    specLine: 'PoE Access Switch 16P · Rak B Bawah',
    titleId: 'Switch Kantor Cabang',
    titleEn: 'Branch Office Switch',
    bodyId:
      'Switch akses 16-port yang menerima uplink langsung dari PABX Kantor Cabang untuk mendistribusikan koneksi jaringan dan daya PoE ke pesawat IP Phone jarak jauh seperti Tower Airnav (5555).',
    bodyEn:
      '16-port PoE access switch receiving an uplink from PABX-CAB to deliver LAN and PoE power to remote branch IP Phones such as Tower Airnav (5555).',
    tipId: 'Menunjukkan arsitektur multi-node di mana area cabang memiliki switch akses tersendiri.',
    tipEn: 'Demonstrates multi-node topology where remote units connect via a dedicated branch access switch.',
  },
  {
    deviceId: 'analog-trunk',
    tab: 'trunk',
    specLine: 'PSTN 8-Port Copper Box · 0411554231 – 0411556733',
    titleId: 'Analog Trunk Provider (Telkom 8-Port)',
    titleEn: 'Analog Trunk Provider (Telkom 8-Port)',
    bodyId:
      'Kotak terminasi jalur telepon analog konvensional (PSTN 8 pasang kabel tembaga dari Telkom). Jalur ini tetap dipertahankan di bandara sebagai cadangan komunikasi darurat dan layanan telepon analog konvensional.',
    bodyEn:
      '8-port legacy Telkom PSTN copper termination box carrying analog lines (0411554231–0411556733). Maintained in airport facilities as reliable analog redundancy.',
    tipId: 'Dari kotak ini, kabel tembaga RJ11 turun langsung menuju rangka MDF di bawahnya.',
    tipEn: 'Copper pairs route directly downward from this box into the Krone MDF frame below.',
  },
  {
    deviceId: 'mdf-lama',
    specLine: 'Krone LSA-PLUS MDF & Terminal Box · Dinding Kanan',
    titleId: 'MDF Kantor Lama & Terminal Box',
    titleEn: 'Legacy MDF & Wall Terminal Box',
    bodyId:
      'Main Distribution Frame (MDF) model Krone LSA-PLUS dan Terminal Box dinding. Perangkat pasif ini mempertemukan jalur tembaga UP0 dari PABX Cabang serta PSTN Analog Trunk untuk disalurkan ke pesawat telepon AMC.',
    bodyEn:
      'Passive Krone LSA-PLUS cross-connect frame and wall Terminal Box. It patches copper UP0 lines from PABX-CAB and analog PSTN pairs out to the AMC desk handset.',
    tipId: 'Tidak membutuhkan daya listrik; seluruh koneksi di dalamnya murni persilangan kabel pasangan tembaga (RJ11).',
    tipEn: 'Fully passive hardware requiring no AC power—it relies purely on physical RJ11 copper cross-connections.',
  },
  {
    deviceId: 'pc-maint',
    tab: 'wbm',
    specLine: 'IP: 172.16.10.25 · ASUS TUF Gaming A15 · Administrator WBM',
    titleId: 'PC Maintenance (Konfigurator WBM)',
    titleEn: 'PC Maintenance (WBM Configurator)',
    bodyId:
      'Laptop teknisi Elektronika Bandara untuk mengakses Web-Based Management (WBM) PABX di https://172.16.10.10. Dari sini admin mengatur akun RBAC, menambah ekstensi baru, memprogram tombol, hingga backup data sistem.',
    bodyEn:
      'Technician workstation used to access the PABX Web-Based Management portal (https://172.16.10.10). Admins configure RBAC accounts, new extensions, key programming, and system backups here.',
    tipId: 'Anda bisa mengetik langsung ke form WBM lewat keyboard virtual 3D maupun keyboard asli saat laptop ini dipilih.',
    tipEn: 'You can type into the WBM form from the 3D laptop keyboard or your physical keyboard when this laptop is selected.',
  },
  {
    deviceId: 'pc-operator',
    tab: 'attendant',
    specLine: 'IP: 172.16.10.26 · Attendant Console · Ekstensi 1100',
    titleId: 'PC Operator (Attendant Console)',
    titleEn: 'PC Operator (Attendant Console)',
    bodyId:
      'Meja kerja Operator Utama Bandara (Ekstensi 1100) yang menjalankan aplikasi Attendant Console. Operator memantau status sibuk/berdering seluruh unit lewat lampu BLF, menjawab panggilan masuk DID, lalu melakukan Hold atau Transfer.',
    bodyEn:
      'Main Airport Attendant workstation (Ext 1100). The operator monitors live BLF status across all airport units, answers incoming DID trunk calls, and performs Hold, Consultation, or Transfer.',
    tipId: 'Saat ada panggilan masuk ke Operator, panel kanan otomatis menampilkan identitas penelepon dan tombol kontrol panggilan.',
    tipEn: 'Incoming operator calls display caller identity and live Hold/Transfer/Recall controls in the Attendant tab.',
  },
  {
    deviceId: 'pc-billing',
    tab: 'billing',
    specLine: 'IP: 172.16.30.15 · Web Billing System & CDR Audit',
    titleId: 'PC Billing (Sistem Billing & Audit CDR)',
    titleEn: 'PC Billing (Web Billing & CDR Audit)',
    bodyId:
      'Komputer khusus administrasi tarif dan pencatatan Call Detail Record (CDR). Panggilan internal antar-ekstensi gratis, sedangkan panggilan keluar atau masuk melalui SIP Trunk dikenakan perhitungan biaya otomatis per detik.',
    bodyEn:
      'Dedicated workstation for Call Detail Record (CDR) logging and tariff auditing. Internal extension calls are free, while calls traversing the SIP Trunk are billed automatically per second.',
    tipId: 'Riwayat panggilan dapat difilter per tanggal/ekstensi lalu diekspor ke laporan Excel (.xlsx) atau CSV.',
    tipEn: 'Call records can be filtered by date or extension and exported as Excel (.xlsx) or CSV reports.',
  },
  {
    deviceId: 'handphone-ext',
    tab: 'trunk',
    specLine: 'Jaringan Seluler 4G/5G · Nomor: +628114400123',
    titleId: 'Handphone Eksternal (Simulator PSTN / Seluler)',
    titleEn: 'External Handphone (PSTN / Mobile Simulator)',
    bodyId:
      'Ponsel eksternal di meja kanan untuk menguji panggilan dari luar jaringan bandara menuju nomor publik DID Telkom (seperti 04113605100), menguji fitur Blacklist penolak nomor asing, serta fitur One-Number Mobile.',
    bodyEn:
      'External smartphone used to place incoming calls from the public network into Telkom DID numbers (e.g., 04113605100), test Blacklist rejection, and test One-Number Mobile ringing.',
    tipId: 'Tombol Panggil, Angkat, dan Tutup tersedia langsung pada bodi ponsel 3D maupun di Tab Trunk & Handphone.',
    tipEn: 'Call, Answer, and Hangup controls work both directly on the 3D phone body and in the Trunk & Mobile tab.',
  },
  {
    deviceId: 'phone-te',
    phoneId: 'phone-te',
    tab: 'phone',
    specLine: 'Ext: 1111 · IP: 172.16.40.11 · OpenStage 15 T (System Client)',
    titleId: 'IP Phone Unit Elban (Ekstensi 1111)',
    titleEn: 'IP Phone Elban Unit (Ext 1111)',
    bodyId:
      'Pesawat telepon IP OpenStage 15 T untuk Unit Elektronika Bandara (Elban) dengan hak panggilan Internasional. Mendukung menu admin tersembunyi (kombinasi 1+0+3) untuk mengatur IP statis dan alamat Server Gateway.',
    bodyEn:
      'OpenStage 15 T System Client assigned to Airport Electronics (Elban) with International Class of Service. Supports the 1+0+3 admin menu to configure static IP and PABX Server Gateway.',
    tipId: 'Saat ada panggilan masuk atau tersambung, layar LCD 3D pesawat ini menampilkan identitas lawan bicara secara real-time.',
    tipEn: 'During ringing or active calls, the 3D handset LCD displays the caller or connected party identity in real time.',
  },
  {
    deviceId: 'phone-ts',
    phoneId: 'phone-ts',
    tab: 'phone',
    specLine: 'Ext: 2222 · IP: 172.16.40.12 · OpenStage 15 T (System Client)',
    titleId: 'IP Phone Desk Informasi (Ekstensi 2222)',
    titleEn: 'IP Phone Information Desk (Ext 2222)',
    bodyId:
      'Pesawat telepon meja Informasi Bandara (Ekstensi 2222). Pesawat ini tergabung dalam Call Group 1000 serta Pickup Group bersama Elban sehingga dapat saling mengambil alih panggilan berdering.',
    bodyEn:
      'Airport Information Desk handset (Ext 2222). Member of Call Group 1000 and Terminal Ops Pickup Group, enabling quick call pickup across neighboring desks.',
    tipId: 'Gunakan gagang telepon 3D, speakerphone, dan keypad angka langsung pada model pesawat atau di emulator panel kanan.',
    tipEn: 'Click the 3D handset, speaker button, or numeric keys directly on the desk phone or in the right-side emulator.',
  },
  {
    deviceId: 'phone-tu',
    phoneId: 'phone-tu',
    tab: 'phone',
    specLine: 'Ext: 3333 · IP: 172.16.40.13 · OpenStage 15 T (SIP Client)',
    titleId: 'IP Phone Costumer Service (Ekstensi 3333)',
    titleEn: 'IP Phone Customer Service (Ext 3333)',
    bodyId:
      'Pesawat telepon Layanan Pelanggan / Costumer Service (Ekstensi 3333) yang dikonfigurasi sebagai SIP Client standar dengan izin panggilan Lokal. Tergabung pula di Call Group 1000 untuk layanan informasi bandara.',
    bodyEn:
      'Customer Service desk phone (Ext 3333) configured as a standard SIP Client with Local calling permission, also participating in Airport Information Call Group 1000.',
    tipId: 'Perbedaan tipe System Client vs SIP Client dapat diamati dan diubah melalui menu Subscribers di WBM.',
    tipEn: 'Differences between System Client and SIP Client provisioning can be inspected in the WBM Subscribers menu.',
  },
  {
    deviceId: 'phone-ppk',
    phoneId: 'phone-ppk',
    tab: 'phone',
    specLine: 'Ext: 4444 · IP: 172.16.40.14 · OpenStage 15 T (System Client)',
    titleId: 'IP Phone Tower PK (Ekstensi 4444)',
    titleEn: 'IP Phone Tower PK (Ext 4444)',
    bodyId:
      'Terminal komunikasi operasional menara pemadam/pengawas (Tower PK) pada ekstensi 4444 dengan hak akses panggilan Nasional dan jalur langsung DID (04113605144) dari SIP Trunk.',
    bodyEn:
      'Operational endpoint for Tower PK (Ext 4444) equipped with National calling Class of Service and direct DID routing (04113605144) from the Telkom SIP Trunk.',
    tipId: 'Coba hubungi ekstensi 4444 dari pesawat lain atau panggil DID 04113605144 dari Handphone Eksternal.',
    tipEn: 'Try dialing 4444 internally or calling DID 04113605144 from the External Handphone.',
  },
  {
    deviceId: 'phone-cab',
    phoneId: 'phone-cab',
    tab: 'phone',
    specLine: 'Ext: 5555 · IP: 172.16.20.65 · Node PABX Cabang (Subnet 172.16.20.x)',
    titleId: 'IP Phone Tower Airnav (Ekstensi 5555)',
    titleEn: 'IP Phone Tower Airnav (Ext 5555)',
    bodyId:
      'Pesawat telepon Tower Airnav yang berada pada segmen jaringan cabang (172.16.20.65) melalui Switch Kantor Cabang dan PABX-CAB. Membuktikan komunikasi antar-node tetap mulus dalam satu sistem terpadu.',
    bodyEn:
      'Tower Airnav IP Phone operating on the branch subnet (172.16.20.65) through Switch Kantor Cabang and PABX-CAB, proving seamless cross-node voice routing.',
    tipId: 'Perhatikan alamat IP-nya yang berada di subnet 172.16.20.x, berbeda dari subnet 172.16.40.x milik terminal utama.',
    tipEn: 'Notice its 172.16.20.x subnet IP, distinct from the main terminal 172.16.40.x subnet.',
  },
  {
    deviceId: 'phone-analog',
    phoneId: 'phone-analog',
    tab: 'phone',
    specLine: 'Ext: 6666 · Jalur Tembaga UP0/RJ11 via MDF & Terminal Box',
    titleId: 'Telepon Digital / Analog AMC (Ekstensi 6666)',
    titleEn: 'AMC Digital / Analog Phone (Ext 6666)',
    bodyId:
      'Pesawat telepon Unit Apron Movement Control (AMC) yang tidak memakai kabel LAN/IP, melainkan terhubung melalui kabel tembaga RJ11 ke Terminal Box dan MDF di dinding kanan. Menunjukkan sifat hybrid Unify X8.',
    bodyEn:
      'Apron Movement Control (AMC) desk phone running over copper RJ11 wiring through the Terminal Box and MDF instead of IP/PoE—demonstrating the hybrid capability of Unify X8.',
    tipId: 'Pesawat ini tetap dapat menelepon dan menerima panggilan dari semua IP Phone secara transparan.',
    tipEn: 'Despite using copper UP0/analog wiring, it calls and receives calls from every IP Phone seamlessly.',
  },
  {
    deviceId: 'phone-new-1',
    phoneId: 'phone-new-1',
    tab: 'phone',
    specLine: '6 Unit Cadangan (Slot Baru #1 – #6) · Status: Kosong / Belum Diinstal',
    titleId: 'Baris Pesawat Telepon Ekstensi Baru (Slot #1–#6)',
    titleEn: 'Expansion Telephone Bench (Slots #1–#6)',
    bodyId:
      'Enam unit pesawat OpenStage 15 T tambahan di meja depan yang sengaja masih berstatus kosong (belum diberi ekstensi dan IP). Digunakan untuk simulasi penambahan perangkat baru mengikuti SOP instalasi teknisi.',
    bodyEn:
      'Six unconfigured OpenStage 15 T phones on the front bench ready for hands-on provisioning practice—assign extensions in WBM, configure IP via menu 1+0+3, and patch PoE cabling.',
    tipId: 'Klik salah satu pesawat slot baru atau tombol Simulasi SOP Instalasi untuk mempraktikkan pemasangan ekstensi dari awal.',
    tipEn: 'Click any empty slot phone or open the SOP Installation simulator to practice full end-to-end provisioning.',
  },
];
