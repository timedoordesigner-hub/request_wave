-- Branches ("cabang") and the many-to-many link to requests.
-- A request can name several branches; a team is not tied to a fixed set of branches,
-- so the relation lives on the request, not on the team.
-- Safe to run more than once.

create table if not exists public.branches (
  id text primary key,
  name text not null,
  region text not null default '',
  created_at timestamptz not null default now(),
  constraint branches_region_name_key unique (region, name)
);

create table if not exists public.request_branches (
  request_id text not null references public.requests(id) on delete cascade,
  branch_id text not null references public.branches(id),
  primary key (request_id, branch_id)
);

create index if not exists request_branches_branch_idx on public.request_branches (branch_id);

alter table public.branches enable row level security;
alter table public.request_branches enable row level security;

drop policy if exists "authenticated read branches" on public.branches;
create policy "authenticated read branches" on public.branches
  for select to authenticated using (true);
drop policy if exists "pm write branches" on public.branches;
create policy "pm write branches" on public.branches
  for all to authenticated using (public.is_pm()) with check (public.is_pm());

drop policy if exists "authenticated read request_branches" on public.request_branches;
create policy "authenticated read request_branches" on public.request_branches
  for select to authenticated using (true);
drop policy if exists "pm write request_branches" on public.request_branches;
create policy "pm write request_branches" on public.request_branches
  for all to authenticated using (public.is_pm()) with check (public.is_pm());

insert into public.branches (id, name, region) values
  ('bali-gatsu', 'Gatsu', 'Bali'),
  ('bali-jimbaran', 'Jimbaran', 'Bali'),
  ('bali-karangasem', 'Karangasem', 'Bali'),
  ('bali-renon', 'Renon', 'Bali'),
  ('bali-singaraja', 'Singaraja', 'Bali'),
  ('bali-tabanan', 'Tabanan', 'Bali'),
  ('bali-gianyar', 'Gianyar', 'Bali'),
  ('bali-mas-ubud', 'Mas Ubud', 'Bali'),
  ('bandung-cipaganti', 'Cipaganti', 'Bandung'),
  ('bandung-creya', 'Creya', 'Bandung'),
  ('bandung-sudirman', 'Sudirman', 'Bandung'),
  ('bandung-mekarwangi', 'Mekarwangi', 'Bandung'),
  ('bekasi-cikarang', 'Cikarang', 'Bekasi'),
  ('bekasi-harapan-indah', 'Harapan Indah', 'Bekasi'),
  ('bekasi-cibitung', 'Cibitung', 'Bekasi'),
  ('bekasi-grand-galaxy', 'Grand Galaxy', 'Bekasi'),
  ('bogor-sentul-city', 'Sentul City', 'Bogor'),
  ('bogor-cibinong', 'Cibinong', 'Bogor'),
  ('bogor-cibubur', 'Cibubur', 'Bogor'),
  ('bogor-cimanggu', 'Cimanggu', 'Bogor'),
  ('jakarta-utara-pik', 'PIK', 'Jakarta Utara'),
  ('jakarta-utara-kelapa-gading', 'Kelapa Gading', 'Jakarta Utara'),
  ('jakarta-utara-pluit', 'Pluit', 'Jakarta Utara'),
  ('jakarta-barat-cengkareng', 'Cengkareng', 'Jakarta Barat'),
  ('jakarta-barat-central-park-mall', 'Central Park Mall', 'Jakarta Barat'),
  ('jakarta-barat-kebon-jeruk', 'Kebon Jeruk', 'Jakarta Barat'),
  ('jakarta-barat-tanjung-duren', 'Tanjung Duren', 'Jakarta Barat'),
  ('jakarta-selatan-fatmawati', 'Fatmawati', 'Jakarta Selatan'),
  ('jakarta-selatan-kemang', 'Kemang', 'Jakarta Selatan'),
  ('jakarta-selatan-jagakarsa', 'Jagakarsa', 'Jakarta Selatan'),
  ('jambi-jambi', 'Jambi', 'Jambi'),
  ('jawa-barat-depok', 'Depok', 'Jawa Barat'),
  ('jawa-barat-kota-baru-parahyangan', 'Kota Baru Parahyangan', 'Jawa Barat'),
  ('jawa-barat-cinere', 'Cinere', 'Jawa Barat'),
  ('jawa-barat-karawang', 'Karawang', 'Jawa Barat'),
  ('jawa-barat-transyogi-cibubur', 'Transyogi Cibubur', 'Jawa Barat'),
  ('jawa-barat-cirebon', 'Cirebon', 'Jawa Barat'),
  ('jawa-tengah-semarang', 'Semarang', 'Jawa Tengah'),
  ('jawa-tengah-solo-surakarta', 'Solo / Surakarta', 'Jawa Tengah'),
  ('jawa-tengah-purwokerto', 'Purwokerto', 'Jawa Tengah'),
  ('jawa-tengah-pekalongan', 'Pekalongan', 'Jawa Tengah'),
  ('jawa-tengah-tegal', 'Tegal', 'Jawa Tengah'),
  ('jawa-timur-malang', 'Malang', 'Jawa Timur'),
  ('jawa-timur-jombang', 'Jombang', 'Jawa Timur'),
  ('jawa-timur-lamongan', 'Lamongan', 'Jawa Timur'),
  ('jawa-timur-sidoarjo', 'Sidoarjo', 'Jawa Timur'),
  ('jawa-timur-mojokerto', 'Mojokerto', 'Jawa Timur'),
  ('jawa-timur-madiun', 'Madiun', 'Jawa Timur'),
  ('jawa-timur-gresik', 'Gresik', 'Jawa Timur'),
  ('jawa-timur-pasuruan', 'Pasuruan', 'Jawa Timur'),
  ('jawa-timur-kediri', 'Kediri', 'Jawa Timur'),
  ('jawa-timur-jember', 'Jember', 'Jawa Timur'),
  ('jawa-timur-nganjuk', 'Nganjuk', 'Jawa Timur'),
  ('kalimantan-barat-pontianak', 'Pontianak', 'Kalimantan Barat'),
  ('kalimantan-timur-balikpapan', 'Balikpapan', 'Kalimantan Timur'),
  ('kepulauan-riau-batam', 'Batam', 'Kepulauan Riau'),
  ('riau-pekanbaru', 'Pekanbaru', 'Riau'),
  ('lombok-mataram', 'Mataram', 'Lombok'),
  ('sulawesi-utara-gorontalo', 'Gorontalo', 'Sulawesi Utara'),
  ('sulawesi-utara-tahuna-kepulauan-sangihe', 'Tahuna Kepulauan Sangihe', 'Sulawesi Utara'),
  ('sulawesi-utara-manado', 'Manado', 'Sulawesi Utara'),
  ('sulawesi-tengah-palu', 'Palu', 'Sulawesi Tengah'),
  ('sulawesi-selatan-makassar', 'Makassar', 'Sulawesi Selatan'),
  ('sumatera-selatan-palembang', 'Palembang', 'Sumatera Selatan'),
  ('sumatera-utara-medan', 'Medan', 'Sumatera Utara'),
  ('sumatera-utara-medan-ringroad', 'Medan Ringroad', 'Sumatera Utara'),
  ('sumatera-lampung', 'Lampung', 'Sumatera'),
  ('sumatera-bangka-belitung', 'Bangka Belitung', 'Sumatera'),
  ('sumatera-pangkal-pinang', 'Pangkal Pinang', 'Sumatera'),
  ('sumatera-barat-bengkulu', 'Bengkulu', 'Sumatera Barat'),
  ('surabaya-cintraland', 'Cintraland', 'Surabaya'),
  ('surabaya-gayungan', 'Gayungan', 'Surabaya'),
  ('surabaya-sukomanunggal', 'Sukomanunggal', 'Surabaya'),
  ('surabaya-mulyorejo-pakuwon', 'Mulyorejo (Pakuwon)', 'Surabaya'),
  ('tangerang-bintaro', 'Bintaro', 'Tangerang'),
  ('tangerang-gading-serpong', 'Gading Serpong', 'Tangerang'),
  ('tangerang-graha-raya', 'Graha Raya', 'Tangerang'),
  ('tangerang-green-lake-city', 'Green Lake City', 'Tangerang'),
  ('tangerang-bsd', 'BSD', 'Tangerang'),
  ('tangerang-cikupa', 'Cikupa', 'Tangerang'),
  ('tangerang-tangcity', 'Tangcity', 'Tangerang'),
  ('tangerang-suvarna-sutera', 'Suvarna Sutera', 'Tangerang'),
  ('yogyakarta', 'Yogyakarta', ''),
  ('overseas-philippines', 'Philippines', 'Overseas'),
  ('overseas-quezon-city', 'Quezon City', 'Overseas'),
  ('overseas-bangladesh', 'Bangladesh', 'Overseas'),
  ('overseas-egypt', 'Egypt', 'Overseas'),
  ('overseas-malaysia', 'Malaysia', 'Overseas'),
  ('overseas-uae', 'UAE', 'Overseas'),
  ('overseas-uzbekistan', 'Uzbekistan', 'Overseas'),
  ('overseas-mena', 'Mena', 'Overseas')
on conflict (id) do nothing;
