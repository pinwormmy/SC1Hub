-- Match the charset of member.id and *_recommend.user_id. No writes for guest sessions.
create table if not exists daily_quiz_result (
    member_id varchar(50) not null,
    play_day date not null,
    choice int not null,
    points int not null,
    primary key (member_id, play_day),
    key idx_quiz_day (play_day),
    constraint fk_quiz_member foreign key (member_id) references member(id) on delete cascade
) default charset=utf8;

-- The event calendar uses local Korean time. No fixtures are seeded without a confirmed draw.
create table if not exists asl_fixture (
    id bigint primary key auto_increment,
    season int not null,
    stage varchar(40) not null,
    player_a varchar(24) not null,
    player_b varchar(24) not null,
    best_of int not null,
    close_at datetime not null,
    source_url varchar(500) not null,
    result_a int,
    result_b int,
    cancelled boolean not null default false,
    unique key uk_asl_fixture (season, stage, player_a, player_b, close_at),
    key idx_asl_close (season, close_at)
) default charset=utf8mb4;

create table if not exists asl_prediction (
    fixture_id bigint not null,
    member_id varchar(50) not null,
    score_a int not null,
    score_b int not null,
    primary key (fixture_id, member_id),
    constraint fk_asl_fixture foreign key (fixture_id) references asl_fixture(id) on delete cascade,
    constraint fk_asl_prediction_member foreign key (member_id) references member(id) on delete cascade
) default charset=utf8;

create table if not exists asl_poll (
    season int not null,
    member_id varchar(50) not null,
    race varchar(1) not null,
    candidate varchar(24) not null,
    primary key (season, member_id),
    constraint fk_asl_poll_member foreign key (member_id) references member(id) on delete cascade
) default charset=utf8;
