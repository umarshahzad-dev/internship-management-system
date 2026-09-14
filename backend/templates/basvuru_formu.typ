#import "base64.typ"
#import "image_helper.typ" as image

#let data = json(sys.inputs.data_file)

#set page(paper: "a4", margin: (x: 1.8cm, top: 1.5cm, bottom: 1.5cm))
#set text(size: 9pt)
#set par(leading: 0.6em)

#let student_name = if "name" in data.student { data.student.name } else { data.student.at("firstName", default: "") + " " + data.student.at("lastName", default: "") }
#let student_tc = data.student.at("tcKimlik", default: data.student.at("tc", default: "10000000146"))
#let student_number = data.student.at("studentNumber", default: data.student.at("number", default: "20260001"))
#let student_class = data.student.at("classYear", default: "3. Sınıf")
#let student_year = data.student.at("academicYear", default: "2026-2027")
#let student_phone = data.student.at("phone", default: "0555 123 4567")
#let student_address = data.student.at("address", default: "Selçuklu / KONYA")

#let company_name = data.company.at("name", default: "Firma Adı")
#let company_address = data.company.at("address", default: "Konya Teknokent, Selçuklu / KONYA")
#let company_industry = data.company.at("industry", default: "Yazılım ve Bilişim Teknolojileri")
#let company_tax = data.company.at("taxNumber", default: "4200000001")
#let company_sgk = data.company.at("sgkNumber", default: "SGK-420001")
#let company_phone = data.company.at("phone", default: "0332 555 1000")
#let company_web = data.company.at("website", default: "www.sirket.com")

#let supervisor = data.at("supervisor", default: (:))
#let supervisor_name = supervisor.at("name", default: "Ahmet Yılmaz")
#let supervisor_title = supervisor.at("title", default: "Kıdemli Mühendis")
#let supervisor_branch = supervisor.at("branch", default: "Bilgisayar Mühendisliği")
#let supervisor_email = supervisor.at("email", default: "supervisor@sirket.com")
#let supervisor_phone = supervisor.at("phone", default: company_phone)
#let supervisor_fax = supervisor.at("fax", default: "0332 555 1001")

#let dept = data.at("department", default: (:))
#let dept_name = dept.at("name", default: "Bilgisayar Mühendisliği")
#let dept_faculty = dept.at("faculty", default: "Bilgisayar ve Bilişim Bilimleri Fakültesi")
#let dept_head = dept.at("headName", default: "Bölüm Başkanı")
#let dept_title = dept.at("headTitle", default: "Bölüm Başkanı")

#let internship = data.at("internship", default: (:))
#let int_start = internship.at("startDate", default: "2026-07-06")
#let int_end = internship.at("endDate", default: "2026-08-28")
#let int_days = internship.at("durationDays", default: internship.at("totalDays", default: 40))
#let is_remote = internship.at("isRemote", default: false)

#let sigs = data.at("signatures", default: (:))

// HEADER
#grid(
  columns: (2.2cm, 1fr, 2.2cm),
  align: (center + horizon, center + horizon, center + horizon),
  [
    #std.image("logo.png", width: 2cm)
  ],
  [
    #text(weight: "bold", size: 10.5pt)[T.C.] \
    #text(weight: "bold", size: 11.5pt)[KONYA TEKNİK ÜNİVERSİTESİ] \
    #text(weight: "bold", size: 10.5pt)[#upper(dept_faculty)] \
    #text(weight: "bold", size: 10pt)[#upper(dept_name) BÖLÜM BAŞKANLIĞI] \
    #v(2pt)
    #rect(fill: rgb("#002347"), radius: 2pt, inset: (x: 10pt, y: 3pt))[
      #text(weight: "bold", size: 10pt, fill: white)[STAJ PROGRAMI BAŞVURU FORMU]
    ]
  ],
  [
    #if "photoFile" in data and data.photoFile != none and data.photoFile != "" [
      #rect(width: 2cm, height: 2.4cm, inset: 0pt, stroke: 0.5pt + rgb("#cbd5e1"), radius: 2pt, clip: true)[
        #std.image(data.photoFile, width: 2cm, height: 2.4cm, fit: "cover")
      ]
    ] else [
      #rect(width: 2cm, height: 2.4cm, stroke: 0.5pt + gray, radius: 2pt)[
        #align(center + horizon)[#text(size: 7.5pt, fill: gray)[Fotoğraf]]
      ]
    ]
  ]
)

#v(0.2cm)

// 1. ÖĞRENCİ BİLGİLERİ
#rect(width: 100%, fill: rgb("#eef2f6"), inset: 4pt)[
  #text(weight: "bold", size: 9pt, fill: rgb("#002347"))[1. ÖĞRENCİ KİMLİK VE İLETİŞİM BİLGİLERİ]
]
#v(-4pt)
#table(
  columns: (3cm, 1fr, 3cm, 1fr),
  stroke: 0.5pt + rgb("#cbd5e1"),
  inset: 4.5pt,
  [*Adı Soyadı*], [#student_name],
  [*T.C. Kimlik No*], [#student_tc],
  [*Öğrenci Numarası*], [#student_number],
  [*Sınıfı / Öğretim Yılı*], [#student_class / #student_year],
  [*E-posta Adresi*], [#data.student.email],
  [*Telefon Numarası*], [#student_phone],
  [*İkametgâh Adresi*], table.cell(colspan: 3)[#student_address]
)

#v(0.15cm)

// 2. İŞYERİ BİLGİLERİ
#rect(width: 100%, fill: rgb("#eef2f6"), inset: 4pt)[
  #text(weight: "bold", size: 9pt, fill: rgb("#002347"))[2. STAJ YAPILACAK İŞYERİ / KURUM BİLGİLERİ]
]
#v(-4pt)
#table(
  columns: (3cm, 1fr, 3cm, 1fr),
  stroke: 0.5pt + rgb("#cbd5e1"),
  inset: 4.5pt,
  [*Kurum / Firma Adı*], table.cell(colspan: 3)[#company_name],
  [*Üretim / Hizmet Alanı*], [#company_industry],
  [*Vergi / SGK No*], [#company_tax / #company_sgk],
  [*İşyeri Telefon*], [#company_phone],
  [*İşyeri Web Adresi*], [#company_web],
  [*İşyeri Adresi*], table.cell(colspan: 3)[#company_address]
)

#v(0.15cm)

// 3. İLGİLİ MÜHENDİS BİLGİLERİ
#rect(width: 100%, fill: rgb("#eef2f6"), inset: 4pt)[
  #text(weight: "bold", size: 9pt, fill: rgb("#002347"))[3. İLGİLİ MÜHENDİS / İŞYERİ EĞİTİCİSİ BİLGİLERİ]
]
#v(-4pt)
#table(
  columns: (3cm, 1fr, 3cm, 1fr),
  stroke: 0.5pt + rgb("#cbd5e1"),
  inset: 4.5pt,
  [*Adı Soyadı*], [#supervisor_name],
  [*Unvanı / Görevi*], [#supervisor_title],
  [*Branşı / Mesleği*], [#supervisor_branch],
  [*E-posta Adresi*], [#supervisor_email],
  [*Telefon No*], [#supervisor_phone],
  [*Faks No*], [#supervisor_fax]
)

#v(0.15cm)

// 4. STAJ TARİHLERİ
#rect(width: 100%, fill: rgb("#eef2f6"), inset: 4pt)[
  #text(weight: "bold", size: 9pt, fill: rgb("#002347"))[4. STAJ TARİHLERİ VE UYGULAMA BİLGİLERİ]
]
#v(-4pt)
#table(
  columns: (3cm, 1fr, 3cm, 1fr),
  stroke: 0.5pt + rgb("#cbd5e1"),
  inset: 4.5pt,
  [*Staja Başlama Tarihi*], [#int_start],
  [*Staj Bitiş Tarihi*], [#int_end],
  [*Staj Süresi (İş Günü)*], [#int_days İş Günü],
  [*Uygulama Şekli*], [#if is_remote [Uzaktan (Çevrimiçi)] else [Yüz Yüze (Kurumda)]]
)

#v(0.15cm)

// 5. İMZALAR
#table(
  columns: (1fr, 1.2fr, 1.2fr),
  stroke: 0.5pt + rgb("#cbd5e1"),
  inset: 4.5pt,
  align: (center, center, center),
  [*ÖĞRENCİ BEYANI*],
  [*İŞYERİ YETKİLİSİ ONAYI*],
  [*BÖLÜM BAŞKANLIĞI ONAYI*],
  [
    #align(left)[#text(size: 7pt)[
      Yukarıdaki bilgilerin doğruluğunu, KTÜN Staj Yönergesi hükümlerine uyacağımı taahhüt ederim.
    ]]
    #v(0.3cm)
    *#student_name* \
    #text(size: 7.5pt)[İmza / Beyan] \
    #text(size: 6.5pt, fill: gray)[#sigs.at("studentDeclarationTimestamp", default: "BEYAN EDİLDİ")]
  ],
  [
    #align(left)[#text(size: 7pt)[
      Öğrencinin belirtilen tarihlerde kurumumuzda staj yapması kabul edilmiştir.
    ]]
    #v(0.3cm)
    *#sigs.at("employerName", default: supervisor_name)* \
    #text(size: 7.5pt)[#sigs.at("employerTitle", default: supervisor_title)] \
    #text(size: 7.5pt)[İşyeri Kaşesi / İmza] \
    #text(size: 6.5pt, fill: gray)[#if sigs.at("employerTimestamp", default: none) != none [#sigs.at("employerTimestamp")] else [İşveren Onayı Bekleniyor]]
  ],
  [
    #align(left)[#text(size: 7pt)[
      Öğrencinin ilgili iş yerinde staj yapması Komisyonumuzca uygun bulunmuştur.
    ]]
    #v(0.3cm)
    *#dept_head* \
    #text(size: 7.5pt)[#dept_title] \
    #text(size: 7.5pt)[Mühür / İmza] \
    #text(size: 6.5pt, fill: gray)[#if sigs.at("commissionTimestamp", default: none) != none [#sigs.at("commissionTimestamp")] else [Komisyon İncelemesinde]]
  ]
)

#v(0.2cm)

// FOOTER WITH QR CODE
#grid(
  columns: (1fr, auto),
  gutter: 0.8cm,
  [
    #text(size: 7pt, fill: rgb("#475569"))[
      *5510 Sayılı Kanun Gereği:* Öğrencinin staj süresince "İş Kazası ve Meslek Hastalığı Sigortası" primi Üniversitemizce karşılanacaktır. \
      *Elektronik Belge:* 5070 Sayılı Elektronik İmza Kanunu kapsamında üretilmiştir. Sağdaki karekod okutularak veya bağlantıdan teyit edilebilir. \
      #link(data.verificationUrl)[#text(size: 6.5pt, fill: rgb("#002347"))[#data.verificationUrl]]
    ]
  ],
  align(center)[
    #image.decode(base64.decode(data.qrCodeBase64), width: 2cm) \
    #text(size: 6.5pt, fill: gray)[Dijital Doğrulama]
  ]
)

// PAGE 2: UZAKTAN STAJ TAAHHÜTNAMESİ (IF isRemote)
#if is_remote == true [
  #pagebreak()
  
  #align(center)[
    #std.image("logo.png", width: 2.2cm)
    #v(0.3cm)
    #text(weight: "bold", size: 12pt)[T.C.] \
    #text(weight: "bold", size: 13pt)[KONYA TEKNİK ÜNİVERSİTESİ] \
    #text(weight: "bold", size: 11pt)[#upper(dept_faculty)] \
    #text(weight: "bold", size: 11pt)[#upper(dept_name) BÖLÜM BAŞKANLIĞI] \
    #v(0.5cm)
    #rect(fill: rgb("#002347"), radius: 2pt, inset: (x: 12pt, y: 5pt))[
      #text(weight: "bold", size: 12pt, fill: white)[UZAKTAN STAJ TAAHHÜTNAMESİ]
    ]
  ]
  
  #v(0.8cm)
  #text(size: 10pt)[
    #par(justify: true, leading: 1.2em)[
      Konya Teknik Üniversitesi Staj Yönergesi ve Bölüm Staj Esasları çerçevesinde; #int_start ile #int_end tarihleri arasında #company_name bünyesinde uzaktan (çevrimiçi / bilişim sistemleri vasıtasıyla) gerçekleştireceğim zorunlu staj çalışmam kapsamında:
      
      1. Kurum tarafından tanımlanan çalışma saatlerine, teknik kurallara ve staj planına eksiksiz uyacağımı,
      2. Günlük staj raporlarını ve defter kayıtlarını mesai günlerinde düzenli olarak sisteme yükleyeceğimi,
      3. Çevrimiçi staj süresince hazırladığım tüm yazılım, rapor ve dokümanların şahsıma ait özgün çalışmalar olduğunu,
      4. İstenildiği takdirde kurum amiri ve bölüm staj komisyonuna uzaktan çalışma faaliyetlerimi tevsik edici kanıtları sunacağımı,
      5. İlgili yasal mevzuat, kişisel verilerin korunması ve kurum gizlilik prensiplerine riayet edeceğimi,
      
      kabul, beyan ve taahhüt ederim.
    ]
  ]
  
  #v(1.5cm)
  #grid(
    columns: (1fr, 1fr),
    [
      *ÖĞRENCİ* \
      *Adı Soyadı:* #student_name \
      *Öğrenci No:* #student_number \
      *T.C. Kimlik No:* #student_tc \
      *Tarih:* #int_start \
      *İmza:* Dijital Olarak Onaylandı
    ],
    align(right)[
      #image.decode(base64.decode(data.qrCodeBase64), width: 2.5cm) \
      #text(size: 7.5pt, fill: gray)[Taahhütname Doğrulama Kodu]
    ]
  )
]