#import "base64.typ"
#import "image_helper.typ" as image

#let data = json(sys.inputs.data_file)
#set text(size: 10pt)
#set page(paper: "a4", margin: (x: 2cm, y: 2cm))

#let student_name = data.student.at("name", default: "Zeynep Yıldız")
#let student_number = data.student.at("number", default: data.student.at("studentNumber", default: "20260001"))
#let student_tc = data.student.at("tc", default: data.student.at("tcKimlik", default: "10000000146"))

#let dept = data.at("department", default: (:))
#let dept_name = dept.at("name", default: "Bilgisayar Mühendisliği")
#let dept_faculty = dept.at("faculty", default: "Bilgisayar ve Bilişim Bilimleri Fakültesi")
#let dept_head = dept.at("headName", default: "Bölüm Başkanı")
#let dept_title = dept.at("headTitle", default: "Bölüm Başkanı")

#let company = data.at("company", default: (:))
#let company_name = company.at("name", default: "Firma Adı")
#let company_address = company.at("address", default: "Adres belirtilmedi")
#let supervisor_name = company.at("supervisorName", default: "İş Yeri Amiri")
#let supervisor_title = company.at("supervisorTitle", default: "İş Yeri Amiri")

#let internship = data.at("internship", default: (:))
#let int_start = internship.at("startDate", default: "2026-07-06")
#let int_end = internship.at("endDate", default: "2026-08-28")
#let int_days = internship.at("totalDays", default: "40")

#let eval = data.at("evaluation", default: (:))
#let is_approved = eval.at("isEmployerApproved", default: false)
#let approval_date = eval.at("approvalDate", default: "Onay Bekliyor")

// ==========================================
// PAGE 1: COVER (KAPAK)
// ==========================================
#align(center)[
  #v(1.2cm)
  #std.image("logo.png", width: 2.8cm)
  #v(0.6cm)
  #text(weight: "bold", size: 14pt)[T.C.] \
  #text(weight: "bold", size: 15pt)[KONYA TEKNİK ÜNİVERSİTESİ] \
  #text(weight: "bold", size: 13pt)[#upper(dept_faculty)] \
  #text(weight: "bold", size: 12pt)[#upper(dept_name) BÖLÜMÜ]
  
  #v(2.5cm)
  #rect(fill: rgb("#002347"), radius: 4pt, inset: (x: 25pt, y: 12pt))[
    #text(weight: "bold", size: 26pt, fill: white)[STAJ DEFTERİ]
  ]
  #v(3cm)
  
  #rect(width: 85%, stroke: 1.5pt + rgb("#002347"), radius: 4pt, inset: 16pt)[
    #align(left)[
      #grid(
        columns: (4cm, 1fr),
        row-gutter: 1.2em,
        [*BÖLÜMÜ*], [: #dept_name],
        [*ÖĞRENCİ NUMARASI*], [: #student_number],
        [*T.C. KİMLİK NO*], [: #student_tc],
        [*ADI SOYADI*], [: #student_name]
      )
    ]
  ]
]

#pagebreak()

// ==========================================
// PAGE 2: INNER COVER (İÇ KAPAK / PRATİK ÇALIŞMA DEFTERİ)
// ==========================================
#align(center)[
  #text(weight: "bold", size: 11pt)[T.C.] \
  #text(weight: "bold", size: 12pt)[KONYA TEKNİK ÜNİVERSİTESİ] \
  #text(weight: "bold", size: 11pt)[#upper(dept_faculty)] \
  #text(weight: "bold", size: 10.5pt)[#upper(dept_name) BÖLÜM BAŞKANLIĞI] \
  #v(3pt)
  #rect(width: 100%, fill: rgb("#002347"), inset: 6pt)[
    #text(weight: "bold", size: 12pt, fill: white)[PRATİK ÇALIŞMA DEFTERİ İÇ KAPAĞI]
  ]
]

#v(0.3cm)

// ÖĞRENCİ BİLGİLERİ
#table(
  columns: (3.5cm, 1fr, 3.2cm),
  stroke: 0.5pt + rgb("#94a3b8"),
  inset: 6pt,
  [*ÖĞRENCİNİN*],
  [
    *Adı Soyadı:* #student_name \
    *T.C. Kimlik No:* #student_tc \
    *Öğrenci Numarası:* #student_number \
    *Bölümü:* #dept_name \
    *Staj Devresi:* Yaz Stajı \
    *Başlama - Bitiş Tarihi:* #int_start — #int_end \
    *Kayıtlı İş Günü Sayısı:* #int_days İş Günü
  ],
  align(center + horizon)[
    #rect(width: 2.8cm, height: 3.4cm, stroke: 0.5pt + gray, radius: 2pt)[
      #align(center + horizon)[#text(size: 8pt, fill: gray)[Öğrenci Fotoğrafı]]
    ]
  ]
)

#v(0.2cm)

// İŞYERİ BİLGİLERİ VE ONAY
#table(
  columns: (3.5cm, 1fr, 6cm),
  stroke: 0.5pt + rgb("#94a3b8"),
  inset: 6pt,
  [*İŞYERİNİN*],
  [
    *Adı:* #company_name \
    *Adresi:* #company_address \
    \
    *İşyeri Sorumlusu / Amiri:* \
    *Adı Soyadı:* #supervisor_name \
    *Unvanı:* #supervisor_title
  ],
  align(center + horizon)[
    #if is_approved == true [
      #text(size: 8.5pt, weight: "bold", fill: rgb("#166534"))[
        TÜM GÜNLÜK RAPORLAR İŞVEREN TARAFINDAN DİJİTAL OLARAK ONAYLANMIŞTIR
      ] \
      #v(3pt)
      #text(size: 7.5pt)[Onay Tarihi: #approval_date]
    ] else [
      #text(size: 8.5pt, fill: rgb("#b45309"), style: "italic")[
        İşveren Dijital Onayı Bekleniyor
      ]
    ]
    #v(0.2cm)
    #image.decode(base64.decode(data.qrCodeBase64), width: 2.2cm) \
    #text(size: 7pt, fill: gray)[Defter Doğrulama Kodu]
  ]
)

#v(0.2cm)

// KOMİSYON İNCELEMESİ
#table(
  columns: (1fr),
  stroke: 0.5pt + rgb("#94a3b8"),
  inset: 8pt,
  align(center)[*BÖLÜM STAJ KOMİSYONU DEĞERLENDİRMESİ VE KANAATİ*],
  [
    #text(size: 9pt)[
      *Yapılan İnceleme Sonucu:* \
      #v(2pt)
      [   ] Öğrencinin #int_days iş günlük staj çalışması eksiksiz *KABUL EDİLMİŞTİR.* \
      [   ] Öğrencinin staj çalışması kısmen kabul edilmiş olup, ...... iş günü geçerli sayılmıştır. \
      [   ] Öğrencinin staj çalışması *REDDEDİLMİŞTİR.*
    ]
    #v(0.5cm)
    #grid(
      columns: (1fr, 1fr),
      align(center)[
        *Staj Komisyon Başkanı* \
        #dept_head \
        #dept_title \
        #v(3pt)
        #text(size: 7.5pt, fill: gray)[İmza / Mühür]
      ],
      align(center)[
        *Bölüm Bilgisi* \
        #dept_name \
        #dept_faculty \
        #v(3pt)
        #text(size: 7.5pt, fill: gray)[Konya Teknik Üniversitesi]
      ]
    )
  ]
)

// ==========================================
// PAGES 3+: DAILY LOGS (GÜNLÜK RAPORLAR)
// ==========================================
#for (i, log) in data.logs.enumerate() [
  #pagebreak(weak: true)
  
  // Header of each log page
  #grid(
    columns: (1fr, 1fr),
    [
      #text(weight: "bold", size: 9.5pt, fill: rgb("#002347"))[KONYA TEKNİK ÜNİVERSİTESİ - STAJ DEFTERİ] \
      #text(size: 8pt, fill: gray)[#student_name (#student_number) · #company_name]
    ],
    align(right)[
      #rect(stroke: 0.5pt + rgb("#002347"), inset: (x: 8pt, y: 3pt), radius: 2pt)[
        #text(weight: "bold", size: 9pt, fill: rgb("#002347"))[GÜN #(i+1)]
      ]
    ]
  )
  #v(-4pt)
  #line(length: 100%, stroke: 1pt + rgb("#002347"))
  #v(0.15cm)
  
  #table(
    columns: (2.5cm, 1fr, 2.5cm, 1.5fr),
    stroke: 0.5pt + rgb("#cbd5e1"),
    inset: 4pt,
    [*Tarih:*], [#log.date],
    [*Bölüm / Birim:*], [#log.department]
  )
  
  #v(0.2cm)
  #text(weight: "bold", size: 9.5pt, fill: rgb("#002347"))[GÜNLÜK YAPILAN ÇALIŞMALAR VE TEKNİK FAALİYETLER:]
  #v(0.1cm)
  
  #rect(width: 100%, height: 17cm, stroke: 0.5pt + rgb("#cbd5e1"), radius: 2pt, inset: 8pt)[
    #text(size: 9pt)[
      #par(justify: true, leading: 1em)[
        #log.content
      ]
    ]
  ]
  
  #v(1fr)
  #line(length: 100%, stroke: 0.5pt + rgb("#cbd5e1"))
  #v(2pt)
  #align(center)[
    #text(size: 8pt)[
      #if is_approved == true [
        *TÜM GÜNLÜK KAYITLAR DİJİTAL OLARAK ONAYLANMIŞTIR* \
        İşyeri Amiri: #supervisor_name | Onay Tarihi: #approval_date
      ] else [
        #text(fill: rgb("#b45309"), style: "italic")[İşveren onayı bekleniyor]
      ]
    ]
  ]
]