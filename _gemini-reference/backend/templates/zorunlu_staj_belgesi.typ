#import "base64.typ"
#import "image_helper.typ" as image

#let data = json(sys.inputs.data_file)

#set page(paper: "a4", margin: (top: 1.5cm, bottom: 1.5cm, left: 2cm, right: 2cm))
#set text(size: 10pt)
#set par(justify: true, leading: 0.9em)

#let student_name = data.student.at("name", default: "Zeynep Yıldız")
#let student_tc = data.student.at("tc", default: data.student.at("tcKimlik", default: "10000000146"))
#let student_number = data.student.at("number", default: data.student.at("studentNumber", default: "20260001"))
#let dept_name = data.department.at("name", default: "Bilgisayar Mühendisliği")
#let dept_faculty = data.department.at("faculty", default: "Bilgisayar ve Bilişim Bilimleri Fakültesi")
#let dept_head = data.department.at("headName", default: "Bölüm Başkanı")
#let dept_title = data.department.at("headTitle", default: "Bölüm Başkanı")
#let company_name = data.at("companyName", default: "...........................................")
#let academic_year = data.at("academicYear", default: "2026-2027")
#let doc_date = data.at("date", default: "13.09.2026")

// HEADER
#align(center)[
  #std.image("logo.png", width: 2cm)
  #v(0.2cm)
  #text(weight: "bold", size: 11pt)[T.C.] \
  #text(weight: "bold", size: 12pt)[KONYA TEKNİK ÜNİVERSİTESİ] \
  #text(weight: "bold", size: 10.5pt)[#upper(dept_faculty)] \
  #text(weight: "bold", size: 10pt)[#upper(dept_name) BÖLÜM BAŞKANLIĞI]
]

#v(0.4cm)

#grid(
  columns: (1fr, 1fr),
  [
    *Sayı :* 19877834-302.14.03/ \
    *Konu :* Zorunlu Staj Belgesi
  ],
  align(right)[
    *Konya, #doc_date*
  ]
)

#v(0.5cm)

#align(center)[
  #text(weight: "bold", size: 12.5pt)[İLGİLİ MAKAMA]
]

#v(0.4cm)

#h(1cm) Konya Teknik Üniversitesi #dept_faculty bünyesinde lisans eğitimi veren *#dept_name* Bölümü öğrencilerinin mezuniyete hak kazanabilmeleri ve mesleki pratiklerini geliştirebilmeleri amacıyla ilgili mevzuat ve müfredat gereğince zorunlu yaz stajı yapmaları gerekmektedir.

#v(0.2cm)

#h(1cm) Aşağıda kimlik bilgileri yer alan bölümümüz öğrencisi, *#academic_year* Eğitim-Öğretim yılı döneminde kurumunuz bünyesinde zorunlu stajını yapma talebinde bulunmuştur:

#v(0.3cm)

#align(center)[
  #table(
    columns: (4cm, 1fr),
    stroke: 0.5pt + rgb("#94a3b8"),
    inset: 6pt,
    [*Adı Soyadı*], [#student_name],
    [*T.C. Kimlik Numarası*], [#student_tc],
    [*Öğrenci Numarası*], [#student_number],
    [*Kayıtlı Olduğu Bölüm*], [#dept_name],
    [*Staj Yapılacak Kurum*], [#company_name]
  )
]

#v(0.2cm)

#h(1cm) 5510 Sayılı Sosyal Sigortalar ve Genel Sağlık Sigortası Kanunu'nun 5/b maddesi ve 5754 sayılı kanun hükümleri uyarınca; öğrencinin staj süresince doğacak *"İş Kazası ve Meslek Hastalığı Sigortası"* primleri Üniversitemiz tarafından karşılanacaktır.

#h(1cm) İlgili öğrencinin kurumunuz bünyesinde staj yapmasının uygun görülmesi durumunda, gerekli iş birliğinin sağlanmasını rica eder, kurumunuza ve yetkililerinize teşekkür ederim.

#v(1.2cm)

#align(right)[
  #text(weight: "bold")[
    #dept_head \
    #dept_name Bölüm Başkanı \
    #dept_title
  ] \
  #v(0.2cm)
  #text(size: 8pt, fill: gray)[(Elektronik Olarak İmzalanmıştır)]
]

#v(1fr)

#line(length: 100%, stroke: 0.5pt + rgb("#cbd5e1"))
#v(0.15cm)

#grid(
  columns: (1fr, auto),
  gutter: 0.8cm,
  [
    #text(size: 7.5pt, fill: rgb("#475569"))[
      *Evrak Doğrulama:* Bu belge 5070 Sayılı Kanun gereğince güvenli elektronik imza ile imzalanmıştır. \
      Belge doğruluğu sağdaki karekod okutularak veya aşağıdaki bağlantıdan teyit edilebilir: \
      #link(data.verificationUrl)[#text(size: 7pt, fill: rgb("#002347"))[#data.verificationUrl]] \
      *Adres:* Konya Teknik Üniversitesi, Akademi Mah. Yeni İstanbul Cad. No:235/1, Selçuklu / KONYA
    ]
  ],
  align(center)[
    #image.decode(base64.decode(data.qrCodeBase64), width: 2.2cm) \
    #text(size: 7pt, fill: gray)[Karekod Doğrulama]
  ]
)